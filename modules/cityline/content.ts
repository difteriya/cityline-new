export type Locale = "az" | "ru" | "en";
export type Localized<T> = { az: T; ru?: T | null; en?: T | null };
export interface Source {
  url: string;
  fetchedAt?: string;
  observedDate?: string;
  approval: "published-original" | "admin-read";
}
export interface Tariff {
  id: string;
  revision: string;
  name: string;
  category: "internet" | "tv";
  downloadMbps: number;
  uploadMbps: number | null;
  amountMinor: string;
  currency: "AZN";
  description: Localized<string>;
  condition?: string;
  cardNote?: string;
  cardNoteRu?: string;
  cardNoteEn?: string;
  source: Source;
}
export const source: Source = {
  url: "https://cityline.az/tarifler/",
  fetchedAt: "2026-10-17T14:59:09Z",
  approval: "published-original",
};
const speeds = [200, 300, 1000];
export const tariffs: readonly Tariff[] = ["internet", "tv"].flatMap(
  (category, index) =>
    speeds.map((speed, i) => ({
      id: `00000007-0000-4000-8000-00000000000${index * 3 + i + 1}`,
      revision: "wp149-2026-10-17",
      name: `Internet${index ? " + TV" : ""} ${speed}`,
      category: category as "internet" | "tv",
      downloadMbps: speed,
      uploadMbps: index ? null : speed,
      amountMinor: String(([25, 30, 45][i] + index * 5) * 100),
      currency: "AZN" as const,
      description: {
        az: index
          ? [
              "Gündəlik istifadə üçün ideal seçim",
              "Film axınlarının əvəzedilməz seçimi",
              "Eyni vaxtda çoxlu cihaz işlədənlər üçün",
            ][i]
          : [
              "Gündəlik istifadə üçün ideal seçim",
              "Axın və oyun üçün əla seçim",
              "Hər cür istifadə növü üçün",
            ][i],
      },
      condition: i ? "GPON sistemli müştərilər üçün" : undefined,
      source,
    })),
);
export interface TechnicalWork {
  id: string;
  title: string;
  address: string;
  startDate: string;
  endDate: string | null;
  status: "finished" | "extended" | "ongoing";
  note?: string;
  source: Source;
}
const technicalSource: Source = {
  url: "https://cityline.az/wp-admin/edit.php?post_type=texniki-is",
  observedDate: "2026-10-17",
  approval: "admin-read",
};
export const technicalWorks: readonly TechnicalWork[] = [
  {
    id: "2725",
    title: "Şəbəkə üzərində görülən texniki iş",
    address: "ATS 450",
    startDate: "2026-10-01",
    endDate: "2026-10-12",
    status: "finished",
    source: technicalSource,
  },
  {
    id: "2341",
    title: "Şəbəkə üzərində görülən texniki iş",
    address: "Atatürk prospekti 71",
    startDate: "2026-04-15",
    endDate: "2026-04-29",
    status: "finished",
    source: technicalSource,
  },
  {
    id: "2324",
    title: "Magistral xəttin yenilənməsi",
    address: "Azadlıq prospekti 184",
    startDate: "2026-04-29",
    endDate: null,
    status: "extended",
    note: "Dəqiq bilinmir",
    source: technicalSource,
  },
];
// Trusted code-first descriptors. Registration into CMS is pending the CMS content runtime.
export const contentTypes = [
  {
    typeKey: "cityline.page",
    schemaVersion: 1,
    localized: ["title", "description", "sections"],
    fields: ["slug", "builderSchemaVersion", "sections", "localeApprovals"],
  },
  {
    typeKey: "cityline.tariff",
    schemaVersion: 1,
    localized: ["name", "description"],
    fields: [
      "downloadMbps",
      "uploadMbps",
      "amountMinor",
      "currency",
      "category",
      "condition",
      "cardNote",
      "cardNoteRu",
      "cardNoteEn",
      "revision",
    ],
  },
  {
    typeKey: "cityline.technical-work",
    schemaVersion: 1,
    localized: ["title", "note"],
    fields: ["address", "startDate", "endDate", "status"],
  },
  {
    typeKey: "cityline.post",
    schemaVersion: 1,
    localized: ["title", "body", "imageAlt"],
    fields: ["slug", "categoryIds", "publishedAt", "image"],
  },
  {
    typeKey: "cityline.service",
    schemaVersion: 1,
    localized: ["title", "body"],
    fields: ["slug", "tariffRefs"],
  },
] as const;
export interface PublishedContentPort {
  mode: "migration-fixture" | "published-repository";
  listTariffs(): readonly Tariff[];
  getTariff(id: string): Tariff | undefined;
  listTechnicalWorks(): readonly TechnicalWork[];
}
export const fixtureRepository: PublishedContentPort = Object.freeze({
  mode: "migration-fixture",
  listTariffs: () => tariffs,
  getTariff: (id: string) => tariffs.find((t) => t.id === id),
  listTechnicalWorks: () => technicalWorks,
});
export function createPublishedRepository(
  adapter: Omit<PublishedContentPort, "mode">,
): PublishedContentPort {
  return { mode: "published-repository", ...adapter };
}
export function selectComparison(
  ids: readonly string[],
  repository: PublishedContentPort = fixtureRepository,
) {
  return [...new Set(ids)]
    .slice(0, 3)
    .map((id) => repository.getTariff(id))
    .filter((t): t is Tariff => !!t);
}
