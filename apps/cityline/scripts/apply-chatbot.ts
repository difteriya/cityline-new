// Local, offline and idempotent: adds the chatbot settings and answers to an existing CMS database.
// Run from the repository root while the CMS API is stopped:
//   npx tsx apps/cityline/scripts/apply-chatbot.ts
// Entries that already exist are never changed, so CMS edits and withdrawals survive a second run.
import { cp, readFile } from "node:fs/promises";
import { connect } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { checkMigrations, ContentRepository, validateDraft, type Database } from "@difcms/cms-api";
import * as schema from "@difcms/cms-api/schema";
import { answerType, settingsType } from "../../../modules/chatbot/content";
import { contentDefinitions, migrationEntries } from "../../../modules/cityline/cms-seed";
const custom = process.argv[2];
const data = path.resolve(
  custom ?? fileURLToPath(new URL("../../cms-api/.cache/cityline/", import.meta.url)),
);
if (!custom) {
  const running = await new Promise<boolean>((resolve) => {
    const socket = connect(4201, "127.0.0.1");
    socket.once("connect", () => (socket.destroy(), resolve(true)));
    socket.once("error", () => resolve(false));
  });
  if (running) throw new Error("CMS API (4201) is running. Stop it first; nothing was changed.");
}
const access = JSON.parse(await readFile(path.join(data, "access.json"), "utf8"));
const backup = path.join(data, `database-before-chatbot-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}`);
await cp(path.join(data, "database"), backup, { recursive: true, errorOnExist: true, force: false });
const engine = new PGlite(path.join(data, "database"));
try {
  const db = drizzle(engine, { schema }) as unknown as Database;
  await checkMigrations(db);
  const entries = new ContentRepository(db);
  const known = new Set(
    (await engine.query<{ id: string }>("SELECT id FROM cms_content_entry")).rows.map((r) => r.id),
  );
  const slugs = new Set(
    (await engine.query<{ slug: string }>("SELECT slug FROM cms_content_entry")).rows.map((r) => r.slug),
  );
  const actor = { id: access.ownerId as string, role: "admin" as const };
  let added = 0;
  for (const { id, ...input } of migrationEntries) {
    if (![answerType, settingsType].includes(input.typeKey) || known.has(id) || slugs.has(input.slug)) continue;
    const draft = validateDraft(JSON.parse(JSON.stringify(input)), contentDefinitions);
    const created = await entries.create(actor, draft, id);
    await entries.mutate(actor, id, created.version, "publish");
    added++;
  }
  console.log(`Chatbot: ${added} added and published, ${known.size} existing entries unchanged.`);
  console.log(`Backup: ${backup}`);
} finally {
  await engine.close();
}
