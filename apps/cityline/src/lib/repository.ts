import { cache } from "react";
import {
  migrationEntries,
  type MigrationEntry,
  type BuilderPage,
} from "../../../../modules/cityline/cms-seed";
import {
  tariffs,
  technicalWorks,
  type Tariff,
  type TechnicalWork,
} from "../../../../modules/cityline/content";
import { contact } from "./content";
export interface PublicEntry {
  id: string;
  revisionId?: string;
  typeKey: string;
  slug: string;
  title: { az: string; ru?: string | null; en?: string | null };
  payload: Record<string, unknown>;
  localeApprovals: { az: boolean; ru: boolean; en: boolean };
}
export interface ContentSnapshot {
  mode: "migration-fixture" | "published-repository";
  entries: PublicEntry[];
  tariffs: Tariff[];
  technicalWorks: TechnicalWork[];
}
export async function readSnapshot(): Promise<ContentSnapshot> {
  const base = process.env.CITYLINE_CMS_ORIGIN;
  if (!base)
    return {
      mode: "migration-fixture",
      entries: migrationEntries,
      tariffs: [...tariffs],
      technicalWorks: [...technicalWorks],
    };
  const origin = new URL(base);
  if (
    !["http:", "https:"].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/"
  )
    throw new Error("Invalid CMS origin");
  const entries: PublicEntry[] = [];
  let offset: number | null = 0;
  for (let batch = 0; offset !== null && batch < 100; batch++) {
    const response = await fetch(
      `${origin.origin}/api/v1/public/entries?offset=${offset}`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error("Published content unavailable");
    const result = (await response.json()) as {
      items: PublicEntry[];
      nextOffset: number | null;
    };
    if (
      !Array.isArray(result.items) ||
      result.items.some((e) => !e.id || !e.typeKey || !e.localeApprovals)
    )
      throw new Error("Invalid published content response");
    entries.push(...result.items);
    if (
      result.nextOffset !== null &&
      (!Number.isInteger(result.nextOffset) || result.nextOffset <= offset)
    )
      throw new Error("Invalid publication pagination");
    offset = result.nextOffset;
  }
  if (offset !== null) throw new Error("Publication pagination limit");
  return {
    mode: "published-repository",
    entries,
    tariffs: entries
      .filter((e) => e.typeKey === "cityline.tariff")
      .map(
        (e) =>
          ({
            ...e.payload,
            id: e.id,
            revision: e.revisionId ?? String(e.payload.revision),
            name: e.title.az,
          }) as unknown as Tariff,
      ),
    technicalWorks: entries
      .filter((e) => e.typeKey === "cityline.technical-work")
      .map(
        (e) =>
          ({
            ...e.payload,
            id: e.id,
            title: e.title.az,
          }) as unknown as TechnicalWork,
      ),
  };
}
// Published content spans several API pages and the CMS API allows 120 requests a minute,
// so visitors arriving within the same few seconds share one read. Failures are not kept.
const SHARE_MS = 3000;
let shared: { at: number; value: Promise<ContentSnapshot> } | undefined;
export const getContentSnapshot = cache((): Promise<ContentSnapshot> => {
  if (shared && Date.now() - shared.at < SHARE_MS) return shared.value;
  const current = { at: Date.now(), value: readSnapshot() };
  shared = current;
  current.value.catch(() => {
    if (shared === current) shared = undefined;
  });
  return current.value;
});
export function pageEntry(snapshot: ContentSnapshot, slug: string) {
  return snapshot.entries.find((e) => e.slug === slug && e.payload.builderPage);
}
export function builderPage(entry: PublicEntry) {
  return entry.payload.builderPage as unknown as BuilderPage;
}
export type SiteSettings = typeof contact & {
  audit?: string;
  complaint?: string;
  payment?: string;
  facebook?: string;
  instagram?: string;
  footerDescription?: string;
  strapline?: string;
};
export function siteSettings(snapshot: ContentSnapshot): SiteSettings {
  const entry = snapshot.entries.find(
    (e) => e.typeKey === "cityline.site-settings",
  );
  if (!entry) throw new Error("Published site settings unavailable");
  const p = entry.payload;
  for (const key of [
    "phone",
    "mobile",
    "email",
    "support",
    "address",
    "account",
  ])
    if (typeof p[key] !== "string" || !p[key])
      throw new Error("Published site settings incomplete");
  return p as unknown as SiteSettings;
}
