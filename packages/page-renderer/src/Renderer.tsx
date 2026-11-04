import type { ReactNode } from "react";
import { WidgetView } from './WidgetView.js';
import {
  coreManifests,
  localeReport,
  manifestFor,
  resolveField,
  safeHref,
  validatePage,
  type Locale,
  type Manifest,
  type Page,
  type Section,
  type LocalReference,
} from "./model.js";
export interface ResolvedData {
  content: string;
  version: string;
}
export type DataResolver = (
  reference: Readonly<LocalReference>,
) => ResolvedData | undefined;
export interface SectionViewProps {
  section: Section;
  locale: Locale;
  headingLevel?: 1 | 2;
  resolveData?: DataResolver;
}
export function SectionView({
  section: s,
  locale,
  headingLevel = 2,
  resolveData,
}: SectionViewProps) {
  const field = (k: string) => resolveField(s, k, locale).value;
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const link =
    typeof s.props.href === "string" &&
    safeHref(s.props.href) &&
    field("linkLabel") ? (
      <a className="pr-link" href={s.props.href}>
        {field("linkLabel")} <span aria-hidden="true">↗</span>
      </a>
    ) : null;
  let content: ReactNode;
  switch (s.type) {
    case "hero":
      content = (
        <>
          <p className="pr-eyebrow">{field("eyebrow")}</p>
          <Heading>{field("title")}</Heading>
          {field("body") ? <p className="pr-body">{field("body")}</p> : null}
          {link}
        </>
      );
      break;
    case "text":
      content = (
        <>
          <h2>{field("title")}</h2>
          <p className="pr-body">{field("body")}</p>
        </>
      );
      break;
    case "features":
      content = (
        <>
          <h2>{field("title")}</h2>
          <div className="pr-cards">
            {["1", "2", "3"].map((n) => (
              <article key={n}>
                <span className="pr-number" aria-hidden="true">
                  0{n}
                </span>
                <h3>{field("title" + n)}</h3>
                <p>{field("body" + n)}</p>
              </article>
            ))}
          </div>
        </>
      );
      break;
    case "faq":
      content = (
        <>
          <h2>{field("title")}</h2>
          {["1", "2"].map((n) => (
            <details key={n}>
              <summary>{field("question" + n)}</summary>
              <p>{field("answer" + n)}</p>
            </details>
          ))}
        </>
      );
      break;
    case "cta":
      content = (
        <>
          <h2>{field("title")}</h2>
          {field("body") ? <p>{field("body")}</p> : null}
          {link}
        </>
      );
      break;
    default:
      content = <WidgetView section={s} locale={locale}/>;
  }
  return (
    <section
      className={`pr-section pr-${s.type} ${!s.visibility.desktop ? "pr-hide-desktop" : ""} ${!s.visibility.mobile ? "pr-hide-mobile" : ""}`}
      data-section-id={s.id}
    >
      {content}
      {Object.entries(s.dataBindings).map(([key, ref]) => {
        const result = resolveData?.(ref);
        return (
          <p
            className="pr-data"
            key={key}
            data-dependency-version={result?.version}
          >
            {result?.content ??
              `Yerli məlumat gözlənilir: ${ref.typeKey} (${key})`}
          </p>
        );
      })}
    </section>
  );
}
export interface RendererExtension {
  manifest: Manifest;
  render: (props: SectionViewProps) => ReactNode;
}
export interface PageRendererProps {
  page: Page;
  locale?: Locale;
  localeApproved?: boolean;
  resolveData?: DataResolver;
  extensions?: readonly RendererExtension[];
  headingPolicy?: "hero-h1" | "external-h1";
}
export function renderReport(
  page: Page,
  locale: Locale = "az",
  approved = false,
  resolveData?: DataResolver,
  registry = coreManifests,
) {
  const validation = validatePage(page, registry);
  const dependencies: { entryId: string; version: string }[] = [];
  const unresolved: string[] = [];
  if (!validation.page)
    return {
      ...validation,
      locale: null,
      dependencies,
      unresolved,
      canPublish: false,
      pageId: null,
      builderSchemaVersion: null,
    };
  for (const s of page.sections)
    for (const [key, ref] of Object.entries(s.dataBindings)) {
      const result = resolveData?.(ref);
      if (result)
        dependencies.push({ entryId: ref.entryId, version: result.version });
      else unresolved.push(`${s.id}.${key}`);
    }
  return {
    ...validation,
    locale: localeReport(
      page,
      locale,
      approved && unresolved.length === 0,
      registry,
    ),
    dependencies,
    unresolved,
    canPublish: validation.canPublish && unresolved.length === 0,
    pageId: page.pageId,
    builderSchemaVersion: page.builderSchemaVersion,
  };
}
export function PageRenderer({
  page,
  locale = "az",
  localeApproved = false,
  resolveData,
  extensions = [],
  headingPolicy = "hero-h1",
}: PageRendererProps) {
  const registry = [...coreManifests, ...extensions.map((e) => e.manifest)];
  const validation = validatePage(page, registry);
  if (!validation.page)
    return (
      <div className="pr-diagnostic" role="alert">
        Səhifə göstərilə bilmir:{" "}
        {validation.diagnostics
          .map((d) => `${d.path}: ${d.message}`)
          .join("; ")}
      </div>
    );
  const report = localeReport(page, locale, localeApproved, registry);
  let heroUsed = false;
  return (
    <div
      className="page-renderer"
      lang={locale}
      data-locale-state={report.status}
      data-can-index={report.canIndex}
    >
      {page.sections.map((s) => {
        const headingLevel =
          headingPolicy === "hero-h1" && s.type === "hero" && !heroUsed ? 1 : 2;
        if (s.type === "hero") heroUsed = true;
        const extension = extensions.find(
          (e) =>
            e.manifest.type === s.type &&
            e.manifest.supportedVersions.includes(s.componentVersion),
        );
        return (
          <div key={s.id}>
            {extension ? (
              extension.render({
                section: s,
                locale,
                headingLevel,
                resolveData,
              })
            ) : manifestFor(s) ? (
              <SectionView
                section={s}
                locale={locale}
                headingLevel={headingLevel}
                resolveData={resolveData}
              />
            ) : (
              <section className="pr-diagnostic" data-section-id={s.id}>
                Dəstəklənməyən bölmə: {s.type} / v{s.componentVersion}. Məlumat
                qorunur; yayım bloklanır.
              </section>
            )}
          </div>
        );
      })}
    </div>
  );
}
