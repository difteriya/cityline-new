import type { Locale, Tariff } from "./content";

export function tariffCardNote(base: Tariff, current: Tariff | undefined, locale: Locale): string {
  const field = locale === "ru" ? "cardNoteRu" : locale === "en" ? "cardNoteEn" : "cardNote";
  return current?.[field]?.trim() || current?.cardNote?.trim() || base[field]?.trim() || base.cardNote?.trim() || "";
}
/** A TV selection resolves an explicitly published bundle; no inferred surcharge. */
export function tvBundleFor(
  base: Tariff,
  items: readonly Tariff[],
): Tariff | undefined {
  const matches = items.filter(
    (t) => t.category === "tv" && t.downloadMbps === base.downloadMbps,
  );
  return matches.length === 1 ? matches[0] : undefined;
}
export function selectedTariff(
  base: Tariff,
  tv: boolean,
  items: readonly Tariff[],
): Tariff | undefined {
  return tv ? tvBundleFor(base, items) : base;
}
export function formatTariffPrice(amountMinor: string): string {
  return new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 2 }).format(
    Number(amountMinor) / 100,
  );
}
