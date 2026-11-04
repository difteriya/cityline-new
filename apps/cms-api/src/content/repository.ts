import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { Database } from "../database/connection.js";
import { audit, bootstrapState, user } from "../database/schema.js";
import { DomainError, checkVersion, type Actor } from "../domain/model.js";
import type { ContentDraft } from "./model.js";

export interface ContentRow extends Record<string, unknown> {
  id: string;
  type_key: string;
  slug: string;
  draft: ContentDraft;
  version: number;
  published_revision_id: string | null;
  created_at: string;
  updated_at: string;
}
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export class ContentRepository {
  constructor(private readonly db: Database) {}
  private async authorize(tx: Transaction, actor: Actor) {
    // Same ordering as admin deactivation: serialize identity check with account mutations.
    await tx
      .select()
      .from(bootstrapState)
      .where(eq(bootstrapState.id, 1))
      .for("update");
    const current = (
      await tx.select().from(user).where(eq(user.id, actor.id))
    )[0];
    if (!current?.active || current.role !== "admin")
      throw new DomainError(401, "UNAUTHENTICATED", "Active admin required");
  }
  async list(typeKey?: string, offset = 0) {
    const result = await this.db.execute<ContentRow>(
      sql`SELECT id,type_key,slug,draft,version,published_revision_id,created_at,updated_at FROM cms_content_entry WHERE (${typeKey ?? null}::text IS NULL OR type_key=${typeKey ?? null}) ORDER BY created_at,id LIMIT 51 OFFSET ${offset}`,
    );
    return {
      items: result.rows.slice(0, 50).map((row) => this.dto(row)),
      nextOffset: result.rows.length > 50 ? offset + 50 : null,
    };
  }
  dto(row: ContentRow) {
    return {
      id: row.id,
      ...row.draft,
      version: row.version,
      publishedRevisionId: row.published_revision_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
  async get(id: string) {
    const row = (
      await this.db.execute<ContentRow>(
        sql`SELECT * FROM cms_content_entry WHERE id=${id}`,
      )
    ).rows[0];
    if (!row) throw new DomainError(404, "NOT_FOUND", "Entry not found");
    return this.dto(row);
  }
  async create(actor: Actor, draft: ContentDraft, requestedId?: string) {
    return this.db.transaction(async (tx) => {
      await this.authorize(tx, actor);
      const id = requestedId ?? randomUUID();
      const row = (
        await tx.execute<ContentRow>(
          sql`INSERT INTO cms_content_entry(id,type_key,slug,draft) VALUES (${id},${draft.typeKey},${draft.slug},${JSON.stringify(draft)}::jsonb) RETURNING *`,
        )
      ).rows[0]!;
      await tx
        .insert(audit)
        .values({
          id: randomUUID(),
          actorId: actor.id,
          action: "entry.created",
          resourceId: id,
        });
      return this.dto(row);
    });
  }
  async mutate(
    actor: Actor,
    id: string,
    expected: number,
    action: "save" | "publish" | "unpublish" | "restore",
    draft?: ContentDraft,
    revisionId?: string,
  ) {
    return this.db.transaction(async (tx) => {
      await this.authorize(tx, actor);
      const row = (
        await tx.execute<ContentRow>(
          sql`SELECT * FROM cms_content_entry WHERE id=${id} FOR UPDATE`,
        )
      ).rows[0];
      if (!row) throw new DomainError(404, "NOT_FOUND", "Entry not found");
      checkVersion(row.version, expected);
      let nextDraft = draft ?? row.draft;
      if (
        draft &&
        (JSON.stringify(draft.payload) !== JSON.stringify(row.draft.payload) ||
          draft.title.az !== row.draft.title.az)
      )
        nextDraft = {
          ...draft,
          localeApprovals: { ...draft.localeApprovals, ru: false, en: false },
        };
      if (draft && draft.typeKey !== row.type_key)
        throw new DomainError(
          422,
          "CONTENT_TYPE_IMMUTABLE",
          "Type cannot change",
        );
      let published = row.published_revision_id;
      if (action === "restore") {
        const restored = (
          await tx.execute<{ snapshot: ContentDraft }>(
            sql`SELECT snapshot FROM cms_content_revision WHERE id=${revisionId} AND entry_id=${id}`,
          )
        ).rows[0];
        if (!restored)
          throw new DomainError(404, "NOT_FOUND", "Revision not found");
        nextDraft = restored.snapshot;
      }
      if (action === "publish") {
        published = randomUUID();
        await tx.execute(
          sql`INSERT INTO cms_content_revision(id,entry_id,entry_version,snapshot,actor_id) VALUES (${published},${id},${row.version},${JSON.stringify(nextDraft)}::jsonb,${actor.id})`,
        );
      }
      if (action === "unpublish") published = null;
      const changed = (
        await tx.execute<ContentRow>(
          sql`UPDATE cms_content_entry SET draft=${JSON.stringify(nextDraft)}::jsonb,slug=${nextDraft.slug},version=version+1,updated_at=now(),published_revision_id=${published},published_slug=CASE WHEN ${action}='publish' THEN ${nextDraft.slug} WHEN ${action}='unpublish' THEN NULL ELSE published_slug END WHERE id=${id} RETURNING *`,
        )
      ).rows[0]!;
      await tx
        .insert(audit)
        .values({
          id: randomUUID(),
          actorId: actor.id,
          action: `entry.${action}`,
          resourceId: id,
        });
      if (action === "publish" || action === "unpublish")
        await tx.execute(
          sql`INSERT INTO cms_content_outbox(id,topic,entry_id,revision_id) VALUES (${randomUUID()},${`entry.${action}`},${id},${published})`,
        );
      return this.dto(changed);
    });
  }
  async revisions(id: string) {
    await this.get(id);
    return {
      items: (
        await this.db.execute(
          sql`SELECT id,entry_version,created_at FROM cms_content_revision WHERE entry_id=${id} ORDER BY created_at DESC,id LIMIT 50`,
        )
      ).rows,
    };
  }
  async published(typeKey?: string, slug?: string, offset = 0) {
    const result = await this.db.execute<{
      id: string;
      revisionId: string;
      snapshot: ContentDraft;
    }>(
      sql`SELECT e.id,r.id AS "revisionId",r.snapshot FROM cms_content_entry e JOIN cms_content_revision r ON r.id=e.published_revision_id WHERE (${typeKey ?? null}::text IS NULL OR e.type_key=${typeKey ?? null}) AND (${slug ?? null}::text IS NULL OR e.published_slug=${slug ?? null}) ORDER BY e.created_at,e.id LIMIT 51 OFFSET ${offset}`,
    );
    return {
      items: result.rows
        .slice(0, 50)
        .map((r) => ({ id: r.id, revisionId: r.revisionId, ...r.snapshot })),
      nextOffset: result.rows.length > 50 ? offset + 50 : null,
    };
  }
}
