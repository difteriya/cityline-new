import type { Localized, Locale, Tariff } from "./content";

export interface TariffAddon {
  id: string;
  revision: string;
  title: Localized<string>;
  amountMinor: string;
  tariffIds: string[];
}
export function validateTariffAddon(value: Record<string, unknown>) {
  if (
    typeof value.amountMinor !== "string" ||
    !/^\d{1,9}$/.test(value.amountMinor) ||
    BigInt(value.amountMinor) > 100000000n
  )
    throw Error("Əlavə seçimin aylıq qiyməti 0–1 000 000 AZN olmalıdır");
  if (
    !Array.isArray(value.tariffIds) ||
    !value.tariffIds.length ||
    value.tariffIds.length > 100 ||
    new Set(value.tariffIds).size !== value.tariffIds.length ||
    value.tariffIds.some(
      (id) =>
        typeof id !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          id,
        ),
    )
  )
    throw Error("Ən az bir tarif seçin; tarif siyahısı təkrarsız olmalıdır");
}
export function tariffAddonsFromEntries(
  entries: readonly {
    id: string;
    typeKey: string;
    revisionId?: string;
    title: Localized<string>;
    payload: Record<string, unknown>;
  }[],
): TariffAddon[] {
  return entries
    .filter((e) => e.typeKey === "cityline.tariff-option")
    .map((e) => {
      validateTariffAddon(e.payload);
      return {
        id: e.id,
        revision: e.revisionId ?? "",
        title: e.title,
        amountMinor: e.payload.amountMinor as string,
        tariffIds: e.payload.tariffIds as string[],
      };
    });
}
export const addonLabel = (option: TariffAddon, locale: Locale) =>
  option.title[locale]?.trim() || option.title.az;
export function addonsFor(
  base: Tariff,
  current: Tariff | undefined,
  options: readonly TariffAddon[],
): TariffAddon[] {
  if (!current) return [];
  return options.filter(
    (o) => o.tariffIds.includes(base.id) || o.tariffIds.includes(current.id),
  );
}
/** Charges only currently published/applicable options, once each, in integer qepiks. */
export function tariffQuote(
  base: Tariff,
  current: Tariff | undefined,
  ids: readonly string[],
  options: readonly TariffAddon[],
  locale: Locale,
): { tariff: Tariff | undefined; addons: TariffAddon[] } {
  const addons = addonsFor(base, current, options).filter((o) =>
    ids.includes(o.id),
  );
  if (!current) return { tariff: undefined, addons: [] };
  return {
    tariff: {
      ...current,
      amountMinor: String(
        addons.reduce(
          (sum, o) => sum + BigInt(o.amountMinor),
          BigInt(current.amountMinor),
        ),
      ),
      name: [current.name, ...addons.map((o) => addonLabel(o, locale))].join(
        " + ",
      ),
    },
    addons,
  };
}
