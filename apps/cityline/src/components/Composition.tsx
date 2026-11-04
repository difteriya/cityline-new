import Link from "next/link";
import {ServicesBlock, TechnicalBlock} from "../../../../modules/cityline/home-content-blocks";
import {
  PageRenderer,
  type Page,
  type RendererExtension,
} from "@difcms/page-renderer";
import { citylineManifests } from "../../../../modules/cityline/blocks";
import {
  fixturePage,
  type BuilderPage,
} from "../../../../modules/cityline/cms-seed";
import {
  technicalWorks,
  type Locale,
} from "../../../../modules/cityline/content";
import { services, records, contact, canonicalPath } from "../lib/content";
import { siteSettings, type ContentSnapshot } from "../lib/repository";
import { Tariffs } from "./Tariffs";
import { PostList } from "./PostList";
import { HomeBlock } from "../../../../modules/cityline/home-blocks";
import {tariffAddonsFromEntries} from '../../../../modules/cityline/tariff-addons';
const date = (value: string) => value.split("-").reverse().join(".");
export function Composition({
  path,
  locale,
  page,
  snapshot,
  displayLocale = "az",
}: {
  path: string;
  locale: Locale;
  page?: BuilderPage;
  snapshot?: ContentSnapshot;
  displayLocale?: Locale;
}) {
  const settings = snapshot ? siteSettings(snapshot) : contact;
  const contentEntries = snapshot?.entries ?? [];
  const excerpt = (payload: Record<string, unknown>) => {
    const p = payload.builderPage as BuilderPage | undefined;
    return (
      p?.sections
        .filter((s) => s.type === "text")
        .map((s) => s.localizedProps.az?.body ?? "")
        .join(" ")
        .slice(0, 230) ?? ""
    );
  };
  const cards = (kind: "campaigns" | "posts") =>
    contentEntries
      .filter(
        (e) =>
          e.typeKey ===
          (kind === "campaigns" ? "cityline.campaign" : "cityline.post"),
      )
      .map((e) => ({
        id: e.id,
        path: "/" + e.slug,
        title: e.title.az,
        paragraphs: [excerpt(e.payload)],
        date: e.payload.publishedAt as string | undefined,
        image: e.payload.image as string | undefined,
      }));
  const serviceRows = contentEntries
    .filter((e) => e.typeKey === "cityline.service")
    .sort(
      (a, b) =>
        services.findIndex((s) => a.slug.endsWith("/" + s.slug)) -
        services.findIndex((s) => b.slug.endsWith("/" + s.slug)),
    )
    .map((e, i) => ({
      slug: e.slug,
      title: e.title.az,
      description: excerpt(e.payload),
      icon: services.find((s) => e.slug.endsWith("/" + s.slug))?.icon ?? "↗",
    }));
  const extensions: RendererExtension[] = citylineManifests.map((manifest) => ({
    manifest,
    render: ({ section }) => {
      const title =
        section.localizedProps[displayLocale]?.title ??
        section.localizedProps.az?.title;
      if (
        [
          "cityline.slider",
          "cityline.marquee",
          "cityline.features",
          "cityline.speedtest",
          "cityline.iptv",
          "cityline.flex-payment",
        ].includes(manifest.type)
      )
        return (
          <HomeBlock
            section={section}
            locale={displayLocale}
            pathPrefix={"/" + locale}
            minimumPrice={
              snapshot?.tariffs.some((t) => t.category === "internet")
                ? Math.min(
                    ...snapshot.tariffs
                      .filter((t) => t.category === "internet")
                      .map((t) => Number(t.amountMinor) / 100),
                  )
                : undefined
            }
            maximumSpeed={
              snapshot?.tariffs.length
                ? Math.max(...snapshot.tariffs.map((t) => t.downloadMbps))
                : undefined
            }
          />
        );
      switch (manifest.type) {
        case "cityline.tariffs":
          return (
            <Tariffs
              locale={locale}
              full={path === "tarifler"}
              items={snapshot?.tariffs}
              options={tariffAddonsFromEntries(contentEntries)}
              textLocale={displayLocale}
              title={title ?? undefined}
            />
          );
        case "cityline.services":
          return <ServicesBlock section={section} locale={displayLocale} routeLocale={locale} rows={serviceRows} />;
        case "cityline.posts":
          return (
            <PostList
              title={title}
              locale={locale}
              posts={contentEntries
                .filter((e) => e.typeKey === "cityline.post")
                .map((e) => ({
                  id: e.id,
                  slug: e.slug,
                  title: e.title.az,
                  summary: excerpt(e.payload),
                  publishedAt: e.payload.publishedAt as string | undefined,
                  categoryIds: Array.isArray(e.payload.categoryIds)
                    ? (e.payload.categoryIds as string[])
                    : [],
                  image: e.payload.image as string | undefined,
                }))}
              categories={contentEntries
                .filter((e) => e.typeKey === "cityline.category")
                .map((e) => ({ id: e.id, title: e.title.az }))}
            />
          );
        case "cityline.campaigns": {
          const isCampaign = true;
          return (
            <section className="news-section" lang="az">
              <div className="section-top">
                <div>
                  <p className="eyebrow">
                    {isCampaign
                      ? "SİZİN ÜÇÜN DAHA ÇOX"
                      : "CITYLINE-DAN YENİLİKLƏR"}
                  </p>
                  <h2>{title}</h2>
                </div>
                <Link
                  className="text-link"
                  href={`/${locale}/${isCampaign ? "kampaniyalar" : "blog"}`}
                >
                  Hamısına bax ↗
                </Link>
              </div>
              <div className={`news-grid ${isCampaign ? "campaigns" : ""}`}>
                {cards(isCampaign ? "campaigns" : "posts").map((r, i) => (
                  <Link
                    className="news-card"
                    href={canonicalPath(r.path.slice(1), locale)}
                    key={r.id}
                  >
                    {r.image ? (
                      <img
                        className="campaign-image"
                        src={r.image}
                        alt={r.title}
                        width="720"
                        height="752"
                        loading="lazy"
                      />
                    ) : null}
                    <div className="news-card-content">
                      <p className="eyebrow">
                        {isCampaign
                          ? "KAMPANİYA"
                          : r.date
                            ? date(r.date.slice(0, 10))
                            : "CITYLINE"}
                      </p>
                      <h3>{r.title}</h3>
                      <p>{r.paragraphs[0]}</p>
                      <span className="text-link">Ətraflı oxu ↗</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        }
        case "cityline.technical":
          return <TechnicalBlock title={title} locale={locale} works={snapshot?.technicalWorks ?? technicalWorks} />;
        case "cityline.contact":
          return (
            <section className="contact-grid" lang="az">
              <div className="contact-card">
                <span className="eyebrow">ƏLAQƏ</span>
                <h2>{title}</h2>
                <a className="phone" href={`tel:${settings.phone}`}>
                  {settings.phone} ↗
                </a>
                <a className="phone" href={`tel:${settings.mobile}`}>
                  {settings.mobile} ↗
                </a>
                <p>Şəhər və mobil telefonlardan zəng edin.</p>
              </div>
              <div className="contact-detail">
                <h3>Bizə yazın</h3>
                <a href={`mailto:${settings.email}`}>{settings.email} ↗</a>
                <a href={`mailto:${settings.support}`}>{settings.support} ↗</a>
                <h3>Ünvan</h3>
                <p>{settings.address}</p>
                <a className="button" href={`mailto:${settings.email}`}>
                  E-poçt göndər ↗
                </a>
              </div>
            </section>
          );
        default:
          return null;
      }
    },
  }));
  const entry = fixturePage(path);
  const resolved =
    page ?? (entry?.payload.builderPage as BuilderPage | undefined);
  if (!resolved) return null;
  return (
    <div
      className={`composition ${path === "" ? "home-composition" : path === "biznes" ? "business-composition" : ""}`}
      lang="az"
    >
      <PageRenderer
        page={resolved as Page}
        locale={displayLocale}
        localeApproved
        extensions={extensions}
        resolveData={(ref) => {
          const t = (snapshot?.tariffs ?? []).find((t) => t.id === ref.entryId);
          return t ? { content: t.name, version: t.revision } : undefined;
        }}
      />
    </div>
  );
}
