import { chatDefinitions, chatSeed } from "../chatbot/content";
import { coreManifests } from "@difcms/page-renderer";
import type {Json} from '@difcms/page-renderer';
import type {ContentDefinition} from '@difcms/cms-api';
import { citylineManifests } from "./blocks";
import { originalHomeSections } from './home-layout';
import {initialHeroImage} from './hero-images';
import {validateTariffAddon} from './tariff-addons';
import migration from "./migration.json";
import { tariffs, technicalWorks, contentTypes } from "./content";
export interface BuilderSection {
  id: string;
  type: string;
  componentVersion: 1;
  /** Optional per-instance styles; validation and scoping belong to DifCMS. */
  customCSS?: string;
  props: Record<string, Json>;
  localizedProps: {
    az: Record<string, string>;
    ru?: Record<string, string | null>;
    en?: Record<string, string | null>;
  };
  visibility: { desktop: true; mobile: true };
  dataBindings: Record<
    string,
    { kind: "local-entry"; typeKey: string; entryId: string }
  >;
}
export interface BuilderPage {
  builderSchemaVersion: 1;
  pageId: string;
  sections: BuilderSection[];
}
export interface MigrationEntry {
  id: string;
  typeKey: string;
  slug: string;
  title: { az: string };
  payload: Record<string, unknown>;
  localeApprovals: { az: true; ru: false; en: false };
}
export function stableId(key: string) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return `00000007-0000-4000-8000-${(h >>> 0).toString(16).padStart(12, "0")}`;
}
export function section(
  key: string,
  type: string,
  az: Record<string, string>,
  props: Record<string, Json> = {},
): BuilderSection {
  return {
    id: stableId(key),
    type,
    componentVersion: 1,
    props,
    localizedProps: { az },
    visibility: { desktop: true, mobile: true },
    dataBindings: {},
  };
}
const info = [
  {
    slug: "",
    title: "Sürətli, sərfəli və etibarlı internet xidməti",
    body: "Ehtiyac olandan daha artığına sahib ol.",
    eyebrow: "CITYLINE-A XOŞ GƏLMİSİNİZ",
  },
  {
    slug: "tarifler",
    title: "Sərfəli və şəffaf internet tarifləri",
    body: "Bütün müştərilərə uyğun seçim",
    eyebrow: "TARİFLƏRİMİZ",
  },
  {
    slug: "biznes",
    title: "Biznesiniz üçün Cityline",
    body: "Ofisinizin ehtiyaclarına uyğun internet, telefoniya və hostinq həllərini birlikdə seçək.",
    eyebrow: "BİZNES ÜÇÜN",
  },
  {
    slug: "xidmetler",
    title: "Ehtiyacın olanı burada tapa bilərsən",
    body: "İnternet, televiziya, telefoniya və hostinq xidmətləri.",
    eyebrow: "XİDMƏTLƏRİMİZ",
  },
  {
    slug: "elaqe",
    title: "7/24 sizin xidmətinizdə",
    body: "Xidmətlərimizlə bağlı hər hansı sualınız, şərhiniz və ya şikayətiniz varsa, bizimlə əlaqə saxlayın.",
    eyebrow: "ƏLAQƏ",
  },
  { slug: "blog", title: "Cityline xəbərləri", body: "", eyebrow: "BLOQ" },
  {
    slug: "kampaniyalar",
    title: "Kampaniyalar",
    body: "Cityline-dan daha çox imkan.",
    eyebrow: "SİZİN ÜÇÜN",
  },
  {
    slug: "texniki-isler",
    title: "Texniki işlər",
    body: "Şəbəkə üzərində görülən texniki işlər haqqında məlumat.",
    eyebrow: "MƏLUMAT",
  },
];
export const migrationEntries: MigrationEntry[] = [
  ...info.map(
    (p) =>
      ({
        id: stableId("page:" + p.slug),
        typeKey: "cityline.page",
        slug: p.slug,
        title: { az: p.title },
        payload: {
          builderPage: {
            builderSchemaVersion: 1,
            pageId: stableId("page:" + p.slug),
            sections: [
              section(p.slug + ":hero", "hero", {
                title: p.title,
                body: p.body,
                eyebrow: p.eyebrow,
              }),
            ],
          },
          source: {
            url:
              p.slug === "kampaniyalar"
                ? "https://cityline.az/wp-json/wp/v2/tarif"
                : p.slug === "texniki-isler"
                  ? "https://cityline.az/wp-admin/edit.php?post_type=texniki-is"
                  : "https://cityline.az/" + p.slug,
            observedDate: "2026-10-17",
            kind: "source-derived-composition",
            approval: "published-original",
          },
        },
        localeApprovals: { az: true, ru: false, en: false },
      }) satisfies MigrationEntry,
  ),
  ...migration.map(
    (p) =>
      ({
        id: stableId(p.path),
        typeKey: p.path.startsWith("/uncategorized")
          ? "cityline.post"
          : p.path.startsWith("/tarif/")
            ? "cityline.campaign"
            : p.path.startsWith("/xidmetlerimiz")
              ? "cityline.service"
              : "cityline.page",
        slug: p.path.slice(1),
        title: { az: p.title },
        payload: {
          builderPage: {
            builderSchemaVersion: 1,
            pageId: stableId(p.path),
            sections: [
              section(p.path + ":hero", "hero", {
                title: p.title,
                eyebrow: p.path.startsWith("/tarif/")
                  ? "KAMPANİYA"
                  : "CITYLINE",
                body: "",
              }),
              section(p.path + ":body", "text", {
                title: "Ətraflı",
                body: p.paragraphs.join("\n\n"),
              }),
            ],
          },
          image: p.path.startsWith("/tarif/")
            ? "/brand/content-" + p.id + ".jpeg"
            : null,
          imageAlt: { az: p.title },
          categoryIds: p.path.startsWith("/uncategorized")
            ? [stableId("category:uncategorized")]
            : [],
          publishedAt: p.date ?? null,
          source: {
            url: p.source,
            fetchedAt: p.fetchedAt,
            approval: "published-original",
          },
        },
        localeApprovals: { az: true, ru: false, en: false },
      }) satisfies MigrationEntry,
  ),
  ...tariffs.map(
    (t) =>
      ({
        id: t.id,
        typeKey: "cityline.tariff",
        slug: t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        title: { az: t.name },
        payload: { ...t },
        localeApprovals: { az: true, ru: false, en: false },
      }) satisfies MigrationEntry,
  ),
  ...technicalWorks.map(
    (t) =>
      ({
        id: stableId("technical:" + t.id),
        typeKey: "cityline.technical-work",
        slug: "technical-" + t.id,
        title: { az: t.title },
        payload: { ...t },
        localeApprovals: { az: true, ru: false, en: false },
      }) satisfies MigrationEntry,
  ),
  {
    id: stableId("category:uncategorized"),
    typeKey: "cityline.category",
    slug: "uncategorized",
    title: { az: "Uncategorized" },
    payload: {
      source: { url: "https://cityline.az/wp-json/wp/v2/posts?per_page=100" },
    },
    localeApprovals: { az: true, ru: false, en: false },
  },
];
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function validDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(value + "T00:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !/[\u0000-\u0020]/.test(value)
    );
  } catch {
    return false;
  }
}
export interface TrustedContentDefinition {
  typeKey: string;
  label: string;
  builderRegistry: typeof coreManifests;
  builder: boolean;
  defaultPayload: Record<string, unknown>;
  validate(payload: unknown): void;
  fields: NonNullable<ContentDefinition['fields']>;
}
export const contentDefinitions: TrustedContentDefinition[] = [
  ...contentTypes,
  { typeKey: "cityline.campaign" },
  { typeKey: "cityline.category" },
  { typeKey: "cityline.site-settings" },
  { typeKey: "cityline.tariff-option" },
].map<TrustedContentDefinition>((t) => ({
  typeKey: t.typeKey,
  label:
    {
      "cityline.page": "Səhifələr",
      "cityline.tariff": "Tariflər",
      "cityline.technical-work": "Texniki işlər",
      "cityline.post": "Yazılar",
      "cityline.service": "Xidmətlər",
      "cityline.campaign": "Kampaniyalar",
      "cityline.category": "Kateqoriyalar",
      "cityline.site-settings": "Sayt parametrləri",
      "cityline.tariff-option": "Tarif əlavə seçimləri",
    }[t.typeKey] ?? t.typeKey,
  builderRegistry: [...coreManifests, ...citylineManifests],
  defaultPayload:
    t.typeKey === "cityline.tariff-option"
      ? {amountMinor:"0",tariffIds:[]}
      : t.typeKey === "cityline.tariff"
      ? {
          category: "internet",
          currency: "AZN",
          downloadMbps: 200,
          uploadMbps: 200,
          amountMinor: "2500",
          description: { az: "" },
          condition: "",
        }
      : t.typeKey === "cityline.technical-work"
        ? {
            status: "ongoing",
            startDate: new Date().toISOString().slice(0, 10),
            address: "",
            endDate: null,
            note: "",
          }
        : t.typeKey === "cityline.post"
          ? { categoryIds: [] }
          : t.typeKey === "cityline.site-settings"
            ? {
                phone: "",
                mobile: "",
                email: "",
                support: "",
                address: "",
                account: "",
                payment: null,
              }
            : {},
  builder: [
    "cityline.page",
    "cityline.post",
    "cityline.service",
    "cityline.campaign",
  ].includes(t.typeKey),
  validate(payload: unknown) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload))
      throw new Error("Payload object required");
    const p = payload as Record<string, unknown>;
    const validImage = (value: unknown) =>
      typeof value === "string" &&
      (/^\/(?!\/)[\w/%.\-]+$/.test(value) || safeExternalUrl(value));
    if (
      p.image !== undefined &&
      p.image !== null &&
      p.image !== "" &&
      !validImage(p.image)
    )
      throw new Error("Invalid image URL");
    if (
      p.gallery !== undefined &&
      (!Array.isArray(p.gallery) ||
        p.gallery.length > 30 ||
        p.gallery.some(
          (image) =>
            !image ||
            typeof image !== "object" ||
            !validImage((image as { url?: unknown }).url) ||
            typeof (image as { alt?: unknown }).alt !== "string",
        ))
    )
      throw new Error("Invalid gallery");
    if (t.typeKey === "cityline.tariff-option") validateTariffAddon(p);
    if (t.typeKey === "cityline.tariff") {
      for (const key of ["cardNote", "cardNoteRu", "cardNoteEn"])
        if (p[key] !== undefined && p[key] !== null &&
          (typeof p[key] !== "string" || (p[key] as string).length > 2000))
          throw new Error("Tarif kartının qeydi maksimum 2000 simvol olmalıdır");
      if (
        !Number.isInteger(p.downloadMbps) ||
        Number(p.downloadMbps) <= 0 ||
        Number(p.downloadMbps) > 100000 ||
        (!(
          p.category === "tv" &&
          (p.uploadMbps === null || p.uploadMbps === "")
        ) &&
          (!Number.isInteger(p.uploadMbps) ||
            Number(p.uploadMbps) <= 0 ||
            Number(p.uploadMbps) > 100000)) ||
        !/^\d+$/.test(String(p.amountMinor)) ||
        BigInt(String(p.amountMinor)) > 100000000n ||
        p.currency !== "AZN" ||
        !["internet", "tv"].includes(String(p.category)) ||
        !p.description ||
        typeof p.description !== "object" ||
        typeof (p.description as { az?: unknown }).az !== "string"
      )
        throw new Error("Invalid tariff");
    }
    if (t.typeKey === "cityline.technical-work") {
      if (
        !["finished", "extended", "ongoing"].includes(String(p.status)) ||
        typeof p.address !== "string" ||
        !p.address.trim() ||
        p.address.length > 500 ||
        !validDate(p.startDate) ||
        (p.endDate !== null &&
          p.endDate !== "" &&
          p.endDate !== undefined &&
          !validDate(p.endDate)) ||
        (typeof p.endDate === "string" &&
          p.endDate !== "" &&
          p.endDate < String(p.startDate))
      )
        throw new Error("Invalid technical work");
    }
    if (
      t.typeKey === "cityline.post" &&
      (!Array.isArray(p.categoryIds) ||
        p.categoryIds.some(
          (id) => typeof id !== "string" || !uuidPattern.test(id),
        ))
    )
      throw new Error("Invalid category references");
    if (t.typeKey === "cityline.site-settings") {
      for (const key of ["phone", "mobile"])
        if (
          typeof p[key] !== "string" ||
          !/^\+[0-9]{8,15}$/.test(p[key] as string)
        )
          throw new Error("Invalid telephone");
      for (const key of ["email", "support"])
        if (
          typeof p[key] !== "string" ||
          !/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(p[key] as string)
        )
          throw new Error("Invalid email");
      if (
        typeof p.address !== "string" ||
        !p.address.trim() ||
        p.address.length > 500
      )
        throw new Error("Invalid address");
      for (const key of [
        "account",
        "facebook",
        "instagram",
        "payment",
        "audit",
        "complaint",
      ])
        if (p[key] !== null && p[key] !== undefined && p[key] !== "") {
          const localPdf=key === "audit" && typeof p[key] === "string" && /^\/api\/v1\/media\/files\/[0-9a-f-]{36}\.pdf$/.test(p[key] as string);
          if (typeof p[key] !== "string" || (!localPdf && !safeExternalUrl(p[key] as string)))
            throw new Error("Invalid external URL");
        }
    }
    for (const key of ["seoTitle", "seoDescription"])
      if (p[key] !== undefined) {
        if (!p[key] || typeof p[key] !== "object" || Array.isArray(p[key]))
          throw new Error("Invalid SEO fields");
        for (const value of Object.values(p[key] as object))
          if (
            value !== null &&
            (typeof value !== "string" || value.length > 500)
          )
            throw new Error("Invalid SEO value");
      }
    if (
      [
        "cityline.page",
        "cityline.post",
        "cityline.service",
        "cityline.campaign",
      ].includes(t.typeKey) &&
      (!p.builderPage || typeof p.builderPage !== "object")
    )
      throw new Error("Builder page required");
  },
  fields:
    t.typeKey === "cityline.site-settings"
      ? [
          "phone",
          "mobile",
          "email",
          "support",
          "address",
          "account",
          "facebook",
          "instagram",
          "payment",
          "audit",
          "complaint",
        ].map((key) => key === "audit"
          ? {key,label:"Audit rəyi (PDF)",kind:"media" as const,mediaKind:"pdf" as const}
          : { key, label: key, kind: "text" as const })
      : t.typeKey === "cityline.post"
        ? [
            {
              key: "categoryIds",
              label: "Kateqoriyalar",
              kind: "json" as const,
              referenceTypeKey: "cityline.category",
            },
          ]
        : t.typeKey === "cityline.tariff-option"
          ? [
              {key:"amountMinor",label:"Aylıq qiymət əlavəsi (AZN)",kind:"money" as const,required:true},
              {key:"tariffIds",label:"Aid olduğu tariflər (çoxlu seçim: Ctrl / ⌘)",kind:"json" as const,referenceTypeKey:"cityline.tariff",required:true},
            ]
        : t.typeKey === "cityline.tariff"
          ? [
              {
                key: "downloadMbps",
                label: "Yükləmə sürəti (Mbps)",
                kind: "number" as const,
                required: true,
              },
              {
                key: "uploadMbps",
                label: "Upload sürəti (Mbps)",
                kind: "number" as const,
                required: false,
              },
              {
                key: "amountMinor",
                label: "Aylıq qiymət (AZN)",
                kind: "money" as const,
                required: true,
              },
              {
                key: "category",
                label: "Növ: internet / tv",
                kind: "text" as const,
                required: true,
              },
              {
                key: "description",
                label: "Tarif açıqlaması (az/ru/en)",
                kind: "json" as const,
                required: true,
              },
              { key: "condition", label: "Şərt", kind: "text" as const },
              { key: "cardNote", label: "Kartın alt qeydi (AZ, istəyə görə)", kind: "textarea" as const },
              { key: "cardNoteRu", label: "Kartın alt qeydi (RU, boşdursa AZ göstərilir)", kind: "textarea" as const },
              { key: "cardNoteEn", label: "Kartın alt qeydi (EN, boşdursa AZ göstərilir)", kind: "textarea" as const },
            ]
          : t.typeKey === "cityline.technical-work"
            ? [
                {
                  key: "address",
                  label: "Ünvan",
                  kind: "text" as const,
                  required: true,
                },
                {
                  key: "startDate",
                  label: "Başlama tarixi",
                  kind: "date" as const,
                  required: true,
                },
                {
                  key: "endDate",
                  label: "Bitmə tarixi",
                  kind: "date" as const,
                },
                {
                  key: "status",
                  label: "Status: finished / extended / ongoing",
                  kind: "text" as const,
                  required: true,
                },
              ]
            : [],
}));
contentDefinitions.push(
  ...chatDefinitions.map((d) => ({ ...d, builderRegistry: [] as typeof coreManifests })),
);
migrationEntries.push(...chatSeed(stableId));
migrationEntries.push({
  id: stableId("site-settings"),
  typeKey: "cityline.site-settings",
  slug: "site-settings",
  title: { az: "Sayt parametrləri" },
  payload: {
    phone: "+994123100066",
    mobile: "+994774100066",
    email: "info@cityline.az",
    support: "support@cityline.az",
    address: "C. Məmmədquluzadə küç., ev 85, məhəllə 254A",
    account: "https://vcc.cityline.az:9443/",
    payment: null,
    audit:
      "https://cityline.az/wp-content/uploads/2025/07/Maliyyə-hesabatlari-Audit-rəyi.pdf",
    complaint: "https://e-complaint.icta.az/",
    source: {
      url: "https://cityline.az/elaqe/",
      fetchedAt: "2026-10-17T14:59:15Z",
    },
  },
  localeApprovals: { az: true, ru: false, en: false },
});
const blocks: Record<string, [string, string][]> = {
  "": [
    ["cityline.tariffs", "İnternetiniz sizə uyğun olsun."],
    ["cityline.services", "Bir bağlantı. Çoxlu imkan."],
    ["cityline.campaigns", "Sizə özəl imkanlar."],
    ["cityline.technical", "Texniki işlər"],
  ],
  tarifler: [["cityline.tariffs", "Tariflər"]],
  xidmetler: [["cityline.services", "Xidmətlərimiz"]],
  blog: [["cityline.posts", "Cityline xəbərləri"]],
  kampaniyalar: [["cityline.campaigns", "Kampaniyalar"]],
  elaqe: [["cityline.contact", "7/24 sizin xidmətinizdə"]],
  "texniki-isler": [["cityline.technical", "Texniki işlər"]],
};
for (const entry of migrationEntries) {
  const builder = entry.payload.builderPage as BuilderPage | undefined;
  if (builder && blocks[entry.slug])
    for (const [type, title] of blocks[entry.slug]) {
      const block = section(entry.slug + ":" + type, type, { title });
      if (type === "cityline.tariffs")
        for (const [index, tariff] of tariffs.entries())
          block.dataBindings["tariff" + (index + 1)] = {
            kind: "local-entry",
            typeKey: "cityline.tariff",
            entryId: tariff.id,
          };
      builder.sections.push(block);
    }
}
export function fixturePage(slug: string) {
  return migrationEntries.find((e) => e.slug === slug && e.payload.builderPage);
}

for (const definition of contentDefinitions)
  if (definition.builder)
    definition.fields.push(
      { key: "seoTitle", label: "SEO başlıq (az/ru/en)", kind: "json" },
      { key: "seoDescription", label: "SEO açıqlama (az/ru/en)", kind: "json" },
    );

const homeSeed = migrationEntries.find((e) => e.slug === "");
if (homeSeed) {
  const sections=originalHomeSections(section);
  const tariffBlock=sections.find(s=>s.type==='cityline.tariffs')!;
  for(const [i,t] of tariffs.entries())tariffBlock.dataBindings['tariff'+(i+1)]={kind:'local-entry',typeKey:'cityline.tariff',entryId:t.id};
  (homeSeed.payload.builderPage as BuilderPage).sections=sections;
  homeSeed.payload.designRevision='cityline-home-original-v1';
}

const businessSeed = migrationEntries.find((e) => e.slug === "biznes")!;
const businessSections = (businessSeed.payload.builderPage as BuilderPage).sections;
Object.assign(businessSections[0].localizedProps.az, { linkLabel: "Fərdi təklif al" });
businessSections[0].props.href = "/az/elaqe";
businessSections.push(
  section("business:internet", "text", { title: "İnternet xidməti", body: "Fiber-optik internet xidməti ilə ofisinizin gündəlik bağlantısını təmin edin. Ünvanınızı və ehtiyacınızı bizimlə bölüşün, uyğun variantı dəqiqləşdirək." }),
  section("business:telephony", "text", { title: "Telefoniya", body: "Cityline-ın telefoniya xidmətləri ilə işgüzar əlaqələrinizi qurun. Xidmət və qoşulma şərtlərini komandamızdan öyrənin." }),
  section("business:hosting", "text", { title: "Hostinq", body: "Şirkət saytınız üçün Cityline hostinq həlləri ilə tanış olun. Mövcud paketlər və texniki tələblər üçün əlaqə saxlayın." }),
);
businessSeed.payload.source = { kind: "new-user-requested-composition", observedDate: "2026-10-17" };

for (const definition of contentDefinitions)
  if (definition.builder)
    definition.fields.push(
      {
        key: "image",
        label: "Əsas şəkil (yerli yol və ya HTTPS)",
        kind: "media",
        mediaKind: "image",
      },
      { key: "imageAlt", label: "Şəkil alt mətni (az/ru/en)", kind: "json" },
      { key: "gallery", label: "Qalereya: url/alt obyektləri", kind: "json" },
    );
const smartHome = migrationEntries.find((e) => e.slug === "tarif/smart-home");
if (smartHome)
  smartHome.payload.gallery = Array.from({ length: 7 }, (_, i) => ({
    url: "/brand/gallery-2638-" + i + ".jpeg",
    alt: "Smart Home paketləri",
  }));
const internetService = migrationEntries.find(
  (e) => e.slug === "xidmetlerimiz/internet-xidmeti",
);
if (internetService) {
  const tariffSection = section(
    "internet-service:tariffs",
    "cityline.tariffs",
    { title: "Tariflər" },
  );
  for (const [i, t] of tariffs.entries())
    tariffSection.dataBindings["tariff" + (i + 1)] = {
      kind: "local-entry",
      typeKey: "cityline.tariff",
      entryId: t.id,
    };
  (internetService.payload.builderPage as BuilderPage).sections.push(
    tariffSection,
  );
}
// Fresh installations receive the same editable hero choices as the explicit local migration.
for (const entry of migrationEntries) {
  const image=initialHeroImage(entry);
  const hero=(entry.payload.builderPage as BuilderPage | undefined)?.sections.find(s=>s.type==='hero');
  if(image&&hero&&!hero.props.image){
    hero.props.image=image.image;
    hero.localizedProps.az.imageAlt=image.alt;
    entry.payload.heroImagesRevision='cityline-inner-hero-v1';
  }
}
