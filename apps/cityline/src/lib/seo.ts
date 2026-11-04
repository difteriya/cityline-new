import { renderReport, coreManifests } from "@difcms/page-renderer";
import { citylineManifests } from "../../../../modules/cityline/blocks";
import {
  builderPage,
  type ContentSnapshot,
  type PublicEntry,
} from "./repository";
import { canonicalPath, indexEnabled, locales } from "./content";
import type { Locale } from "../../../../modules/cityline/content";
export function entryReady(
  entry: PublicEntry,
  locale: Locale,
  snapshot: ContentSnapshot,
) {
  if (!entry.localeApprovals[locale] || !entry.title[locale]) return false;
  const page = builderPage(entry);
  // Dynamic module blocks currently expose AZ business copy. A translated block title alone
  // cannot approve all of its tariff/service/contact dependencies for indexing.
  if (
    locale !== "az" &&
    page.sections.some((s) => s.type.startsWith("cityline."))
  )
    return false;
  const report = renderReport(
    page,
    locale,
    true,
    (ref) => {
      const t = snapshot.tariffs.find((t) => t.id === ref.entryId);
      return t ? { content: t.name, version: t.revision } : undefined;
    },
    [...coreManifests, ...citylineManifests],
  );
  return report.canPublish && report.locale?.canIndex === true;
}
export function entrySeo(
  entry: PublicEntry,
  locale: Locale,
  snapshot: ContentSnapshot,
) {
  const ready = entryReady(entry, locale, snapshot);
  const displayLocale = ready ? locale : "az";
  const seoTitles = entry.payload.seoTitle as
    Partial<Record<Locale, string>> | undefined;
  const descriptions = entry.payload.seoDescription as
    Partial<Record<Locale, string>> | undefined;
  const body = builderPage(entry)
    .sections.map(
      (s) =>
        s.localizedProps[displayLocale]?.body ??
        s.localizedProps.az?.body ??
        "",
    )
    .join(" ")
    .trim();
  const description =
    descriptions?.[displayLocale] ?? (body || entry.title.az).slice(0, 160);
  const alternates: Record<string, string> = {
    "x-default": canonicalPath(entry.slug),
  };
  for (const language of locales)
    if (entryReady(entry, language, snapshot))
      alternates[language] = canonicalPath(entry.slug, language);
  return {
    ready,
    displayLocale,
    title:
      (seoTitles?.[displayLocale] ??
        entry.title[displayLocale] ??
        entry.title.az) + " | Cityline",
    description,
    canonical: canonicalPath(entry.slug, displayLocale),
    alternates,
    index: ready && indexEnabled(),
  };
}
