import { widgetManifests } from './widgets.js';
export type Locale = "az" | "ru" | "en";
export type Json =
  null | boolean | number | string | Json[] | { [key: string]: Json };
export interface LocalReference {
  kind: "local-entry";
  typeKey: string;
  entryId: string;
}
export interface Section {
  id: string;
  type: string;
  componentVersion: number;
  props: Record<string, Json>;
  localizedProps: Partial<Record<Locale, Record<string, string | null>>>;
  visibility: { desktop: boolean; mobile: boolean };
  dataBindings: Record<string, LocalReference>;
}
export interface Page {
  builderSchemaVersion: 1;
  pageId: string;
  sections: Section[];
}
export interface Diagnostic {
  path: string;
  code: string;
  message: string;
}
export interface Control {
  key: string;
  label: string;
  kind: "text" | "textarea" | "url";
  required: boolean;
  localized: boolean;
  defaultValue?:string;
}
export interface Manifest {
  type: string;
  label: string;
  description: string;
  supportedVersions: readonly number[];
  rendererRef: string;
  migrations: readonly string[];
  controls: readonly Control[];
}
export const MAX_JSON_BYTES = 256 * 1024;
export const MAX_SECTIONS = 60;
const localized = (
  key: string,
  label: string,
  required = true,
  kind: Control["kind"] = "text",
): Control => ({ key, label, required, kind, localized: true });
export const coreManifests: readonly Manifest[] = Object.freeze([
  ...widgetManifests,
  {
    type: "hero",
    label: "Başlıq",
    description: "Səhifənin əsas mesajı",
    supportedVersions: [1],
    rendererRef: "core/hero",
    migrations: [],
    controls: [
      localized("eyebrow", "Üst yazı", false),
      localized("title", "Başlıq"),
      localized("body", "Açıqlama", false, "textarea"),
      localized("linkLabel", "Keçid mətni", false),
      {
        key: "href",
        label: "Keçid ünvanı",
        kind: "url",
        required: false,
        localized: false,
      },
    ],
  },
  {
    type: "text",
    label: "Mətn",
    description: "Sadə mətn · HTML deyil",
    supportedVersions: [1],
    rendererRef: "core/text",
    migrations: [],
    controls: [
      localized("title", "Başlıq"),
      localized("body", "Mətn", true, "textarea"),
    ],
  },
  {
    type: "features",
    label: "Üstünlüklər",
    description: "Üç aydın üstünlük",
    supportedVersions: [1],
    rendererRef: "core/features",
    migrations: [],
    controls: [
      localized("title", "Başlıq"),
      ...["1", "2", "3"].flatMap((n) => [
        localized("title" + n, n + ". başlıq"),
        localized("body" + n, n + ". açıqlama", false, "textarea"),
      ]),
    ],
  },
  {
    type: "faq",
    label: "Sual və cavab",
    description: "İki açılıb bağlanan cavab",
    supportedVersions: [1],
    rendererRef: "core/faq",
    migrations: [],
    controls: [
      localized("title", "Başlıq"),
      ...["1", "2"].flatMap((n) => [
        localized("question" + n, n + ". sual"),
        localized("answer" + n, n + ". cavab", true, "textarea"),
      ]),
    ],
  },
  {
    type: "cta",
    label: "Çağırış",
    description: "Növbəti addıma keçid",
    supportedVersions: [1],
    rendererRef: "core/cta",
    migrations: [],
    controls: [
      localized("title", "Başlıq"),
      localized("body", "Açıqlama", false, "textarea"),
      localized("linkLabel", "Keçid mətni"),
      {
        key: "href",
        label: "Keçid ünvanı",
        kind: "url",
        required: true,
        localized: false,
      },
    ],
  },
]);
export function manifestFor(
  section: Pick<Section, "type" | "componentVersion">,
  registry = coreManifests,
) {
  return registry.find(
    (m) =>
      m.type === section.type &&
      m.supportedVersions.includes(section.componentVersion),
  );
}
export function safeHref(value: string): boolean {
  return (
    value.length <= 2048 &&
    !/[\u0000-\u0020\u007f\\<>]/.test(value) &&
    (/^\/(?!\/)/.test(value) ||
      /^#[a-zA-Z][\w-]*$/.test(value) ||
      (/^https:\/\//i.test(value) &&
        (() => {
          try {
            const u = new URL(value);
            return !!u.hostname && !u.username && !u.password;
          } catch {
            return false;
          }
        })()) ||
      /^mailto:[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(value) ||
      /^tel:\+?[0-9-]{5,20}$/.test(value))
  );
}
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const record = (v: unknown): v is Record<string, unknown> =>
  !!v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));
export function validatePage(
  input: unknown,
  registry = coreManifests,
): { page?: Page; diagnostics: Diagnostic[]; canPublish: boolean } {
  const diagnostics: Diagnostic[] = [];
  const issue = (path: string, code: string, message: string) =>
    diagnostics.push({ path, code, message });
  const walk = (v: unknown, path: string, depth = 0): void => {
    if (depth > 12) {
      issue(path, "DEPTH", "Maksimum dərinlik aşıldı");
      return;
    }
    if (
      typeof v === "string" &&
      (v.length > 12000 || /<\s*\/?\s*[a-z!]|&#(?:x[0-9a-f]+|\d+);/i.test(v))
    )
      issue(path, "UNSAFE_TEXT", "HTML və kod qəbul edilmir");
    if (typeof v === "number" && !Number.isFinite(v))
      issue(path, "VALUE", "Sonlu rəqəm olmalıdır");
    if (v && typeof v === "object") {
      if (!Array.isArray(v) && !record(v))
        issue(path, "PROTOTYPE", "Sadə JSON obyekti olmalıdır");
      for (const [k, x] of Object.entries(v)) {
        if (["__proto__", "prototype", "constructor"].includes(k))
          issue(path + "." + k, "PROTOTYPE", "Qadağan olunmuş açar");
        walk(x, path + "." + k, depth + 1);
      }
    } else if (
      !["string", "boolean", "number"].includes(typeof v) &&
      v !== null
    )
      issue(path, "VALUE", "JSON dəyəri olmalıdır");
  };
  for (const error of validateRegistry(registry))
    issue("$.registry", "REGISTRY", error);
  walk(input, "$");
  const keys = (
    obj: Record<string, unknown>,
    allowed: string[],
    path: string,
  ) => {
    for (const k of Object.keys(obj))
      if (!allowed.includes(k)) issue(path + "." + k, "FIELD", "Naməlum sahə");
  };
  if (!record(input)) {
    issue("$", "SHAPE", "Səhifə obyekti tələb olunur");
    return { diagnostics, canPublish: false };
  }
  keys(input, ["builderSchemaVersion", "pageId", "sections"], "$");
  if (input.builderSchemaVersion !== 1)
    issue("$.builderSchemaVersion", "VERSION", "Yalnız v1 dəstəklənir");
  if (typeof input.pageId !== "string" || !uuid.test(input.pageId))
    issue("$.pageId", "ID", "UUID tələb olunur");
  if (!Array.isArray(input.sections) || input.sections.length > MAX_SECTIONS)
    issue("$.sections", "LIMIT", "Ən çox 60 bölmə");
  const ids = new Set<string>();
  if (Array.isArray(input.sections))
    input.sections.forEach((s: unknown, i: number) => {
      const p = `$.sections[${i}]`;
      if (!record(s)) {
        issue(p, "SHAPE", "Bölmə obyekti tələb olunur");
        return;
      }
      keys(
        s,
        [
          "id",
          "type",
          "componentVersion",
          "props",
          "localizedProps",
          "visibility",
          "dataBindings",
        ],
        p,
      );
      if (typeof s.id !== "string" || !uuid.test(s.id) || ids.has(s.id))
        issue(p + ".id", "ID", "Unikal UUID tələb olunur");
      else ids.add(s.id);
      if (typeof s.type !== "string" || !/^[a-z][a-z0-9.-]{0,63}$/.test(s.type))
        issue(p + ".type", "TYPE", "Sabit type açarı tələb olunur");
      if (
        !Number.isInteger(s.componentVersion) ||
        Number(s.componentVersion) < 1
      )
        issue(
          p + ".componentVersion",
          "VERSION",
          "Müsbət tam versiya tələb olunur",
        );
      for (const k of ["props", "localizedProps", "visibility", "dataBindings"])
        if (!record(s[k])) issue(p + "." + k, "SHAPE", "Obyekt tələb olunur");
      if (record(s.visibility)) {
        keys(s.visibility, ["desktop", "mobile"], p + ".visibility");
        if (
          typeof s.visibility.desktop !== "boolean" ||
          typeof s.visibility.mobile !== "boolean"
        )
          issue(
            p + ".visibility",
            "VALUE",
            "desktop/mobile boolean tələb olunur",
          );
      }
      if (record(s.dataBindings))
        for (const [k, ref] of Object.entries(s.dataBindings)) {
          const path = p + ".dataBindings." + k;
          if (!/^[a-z][\w-]*$/i.test(k) || !record(ref)) {
            issue(path, "BINDING", "Typed local reference tələb olunur");
            continue;
          }
          keys(ref, ["kind", "typeKey", "entryId"], path);
          if (
            ref.kind !== "local-entry" ||
            typeof ref.typeKey !== "string" ||
            !/^[a-z][\w.-]{0,63}$/i.test(ref.typeKey) ||
            typeof ref.entryId !== "string" ||
            !uuid.test(ref.entryId)
          )
            issue(
              path,
              "BINDING",
              "Yalnız local-entry/typeKey/entryId qəbul edilir",
            );
        }
      const m = registry.find(
        (m) =>
          m.type === s.type &&
          m.supportedVersions.includes(Number(s.componentVersion)),
      );
      if (!m) {
        issue(
          p,
          "UNKNOWN_COMPONENT",
          "Komponent və ya versiya dəstəklənmir; məlumat saxlanıldı",
        );
        return;
      }

      if (record(s.props)) {
        keys(
          s.props,
          m.controls.filter((c) => !c.localized).map((c) => c.key),
          p + ".props",
        );
        for (const c of m.controls.filter((c) => !c.localized)) {
          const v = s.props[c.key];
          if (v === undefined && !c.required) continue;
          if (
            typeof v !== "string" ||
            (c.required && !v.trim()) ||
            (c.kind === "url" && v !== "" && !safeHref(v))
          )
            issue(
              p + ".props." + c.key,
              "URL",
              "Təhlükəsiz keçid tələb olunur",
            );
        }
      }
      if (record(s.localizedProps)) {
        keys(s.localizedProps, ["az", "ru", "en"], p + ".localizedProps");
        for (const [l, fields] of Object.entries(s.localizedProps)) {
          if (!record(fields)) {
            issue(
              p + ".localizedProps." + l,
              "SHAPE",
              "Dil sahələri obyekti tələb olunur",
            );
            continue;
          }
          keys(
            fields,
            m.controls.filter((c) => c.localized).map((c) => c.key),
            p + ".localizedProps." + l,
          );
          for (const [k, v] of Object.entries(fields)) {
            const c = m.controls.find((c) => c.key === k && c.localized);
            if (
              v !== null &&
              (typeof v !== "string" || (c?.required && !v.trim()))
            )
              issue(
                p + ".localizedProps." + l + "." + k,
                "TEXT",
                "Tələb olunan mətn boş ola bilməz",
              );
          }
        }
        const az = record(s.localizedProps.az) ? s.localizedProps.az : {};
        for (const c of m.controls.filter((c) => c.localized && c.required))
          if (typeof az[c.key] !== "string" || !(az[c.key] as string).trim())
            issue(
              p + ".localizedProps.az." + c.key,
              "REQUIRED",
              "AZ mənbə mətni tələb olunur",
            );
      }
    });
  const structural = diagnostics.some((d) => d.code !== "UNKNOWN_COMPONENT");
  return {
    page: structural ? undefined : (input as unknown as Page),
    diagnostics,
    canPublish: diagnostics.length === 0,
  };
}
export function importPage(json: string, registry = coreManifests) {
  if (new TextEncoder().encode(json).length > MAX_JSON_BYTES)
    return {
      diagnostics: [
        { path: "$", code: "SIZE", message: "JSON 256 KiB həddini aşır" },
      ],
      canPublish: false,
    };
  try {
    return validatePage(JSON.parse(json), registry);
  } catch {
    return {
      diagnostics: [{ path: "$", code: "JSON", message: "JSON oxuna bilmir" }],
      canPublish: false,
    };
  }
}
export function exportPage(page: Page) {
  return JSON.stringify(page, null, 2);
}
export function resolveField(section: Section, key: string, locale: Locale) {
  const own = section.localizedProps[locale]?.[key];
  return {
    value: own ?? section.localizedProps.az?.[key] ?? "",
    fallback: locale !== "az" && own == null,
  };
}
export function localeReport(
  page: Page,
  locale: Locale,
  approved = false,
  registry = coreManifests,
) {
  const fallbacks: string[] = [];
  let requiredComplete = true;
  for (const s of page.sections) {
    const m = manifestFor(s, registry);
    if (!m) {
      requiredComplete = false;
      continue;
    }
    for (const c of m.controls.filter((c) => c.localized)) {
      const r = resolveField(s, c.key, locale);
      if (r.fallback) fallbacks.push(`${s.id}.${c.key}`);
      if (c.required && !s.localizedProps[locale]?.[c.key]?.trim())
        requiredComplete = false;
    }
  }
  const canIndex =
    approved && requiredComplete && validatePage(page, registry).canPublish;
  return {
    locale,
    fallbacks,
    requiredComplete,
    canIndex,
    status: canIndex ? "ready" : "fallback",
    robots: canIndex ? "index,follow" : "noindex,follow",
    canonicalLocale: canIndex ? locale : "az",
  };
}
export function createSection(
  type: string,
  id = crypto.randomUUID(),
  registry = coreManifests,
): Section {
  const m = registry.find((m) => m.type === type);
  if (!m) throw Error("Unknown component");
  const az: Record<string, string> = {};
  const props: Record<string, Json> = {};
  for (const c of m.controls) {
    if (c.localized) az[c.key] = c.required ? c.label : "";
    else props[c.key] = c.defaultValue ?? (c.required ? "/contact" : "");
  }
  return {
    id,
    type,
    componentVersion: m.supportedVersions[0],
    props,
    localizedProps: { az },
    visibility: { desktop: true, mobile: true },
    dataBindings: {},
  };
}
export function addSection(
  page: Page,
  section: Section,
  index = page.sections.length,
): Page {
  if (page.sections.length >= MAX_SECTIONS) throw Error("60 bölmə həddi");
  return {
    ...page,
    sections: [
      ...page.sections.slice(0, index),
      structuredClone(section),
      ...page.sections.slice(index),
    ],
  };
}
export function reorderSection(page: Page, from: number, to: number): Page {
  if (
    from < 0 ||
    to < 0 ||
    from >= page.sections.length ||
    to >= page.sections.length ||
    from === to
  )
    return page;
  const sections = [...page.sections];
  const [section] = sections.splice(from, 1);
  sections.splice(to, 0, section);
  return { ...page, sections };
}
export function duplicateSection(
  page: Page,
  id: string,
  newId = crypto.randomUUID(),
): Page {
  const i = page.sections.findIndex((s) => s.id === id);
  if (i < 0) return page;
  return addSection(
    page,
    { ...structuredClone(page.sections[i]), id: newId },
    i + 1,
  );
}

/** Trusted code registration only. Persisted JSON cannot install a manifest or renderer. */
export function validateRegistry(registry: readonly Manifest[]): string[] {
  const errors: string[] = [];
  const types = new Set<string>();
  for (const m of registry) {
    if (types.has(m.type)) errors.push("Duplicate component type: " + m.type);
    types.add(m.type);
    if (!/^[a-z][a-z0-9.-]{0,63}$/.test(m.type))
      errors.push("Invalid type: " + m.type);
    if (
      !m.supportedVersions.length ||
      m.supportedVersions.some((v) => !Number.isInteger(v) || v < 1) ||
      new Set(m.supportedVersions).size !== m.supportedVersions.length
    )
      errors.push("Invalid supported versions: " + m.type);
    if (!m.rendererRef) errors.push("Renderer reference required: " + m.type);
    const keys = new Set<string>();
    for (const c of m.controls) {
      if (
        keys.has(c.key) ||
        !c.key ||
        !["text", "textarea", "url"].includes(c.kind) ||
        typeof c.required !== "boolean" ||
        typeof c.localized !== "boolean" ||
        (c.localized && c.kind === "url")
      )
        errors.push("Invalid or duplicate control: " + m.type + "." + c.key);
      keys.add(c.key);
    }
  }
  return errors;
}
