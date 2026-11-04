import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { entrySeo } from "../../../lib/seo";
import { citylineManifests } from "../../../../../../modules/cityline/blocks";
import {
  getContentSnapshot,
  pageEntry,
  builderPage,
  siteSettings,
} from "../../../lib/repository";
import { Composition } from "../../../components/Composition";
import { Header } from "../../../components/Header";
import { Footer } from "../../../components/Footer";
import {
  labels,
  locales,
  nav,
  pageTitle,
  pageSeo,
  siteOrigin,
  safeJson,
  canonicalPath,
  getPage,
} from "../../../lib/content";
import type { Locale } from "../../../../../../modules/cityline/content";
type Params = Promise<{ locale: string; slug?: string[] }>;
function resolve(p: { locale: string; slug?: string[] }) {
  if (!locales.includes(p.locale as Locale)) notFound();
  const path = (p.slug ?? []).map(decodeURIComponent).join("/");
  return { locale: p.locale as Locale, path };
}
export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { locale, path } = resolve(await params);
  const snapshot = await getContentSnapshot();
  const entry = pageEntry(snapshot, path);
  if (!entry) notFound();
  const seo = entrySeo(entry, locale, snapshot);
  return {
    metadataBase: new URL(siteOrigin()),
    title: seo.title,
    description: seo.description,
    alternates: { canonical: seo.canonical, languages: seo.alternates },
    robots: { index: seo.index, follow: true },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: seo.canonical,
      type: path.startsWith("uncategorized/") ? "article" : "website",
      siteName: "Cityline",
      locale: "az_AZ",
      images: [
        { url: "/brand/logo.svg", width: 625, height: 397, alt: "Cityline" },
      ],
    },
    twitter: {
      card: "summary",
      title: seo.title,
      description: seo.description,
      images: ["/brand/logo.svg"],
    },
  };
}
export default async function Page({ params }: { params: Params }) {
  const { locale, path } = resolve(await params);
  const snapshot = await getContentSnapshot();
  const entry = pageEntry(snapshot, path);
  if (!entry) notFound();
  const contact = siteSettings(snapshot);
  const l = labels[locale];
  const seo = entrySeo(entry, locale, snapshot);
  const publishedAt =
    typeof entry.payload.publishedAt === "string"
      ? entry.payload.publishedAt
      : undefined;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteOrigin()}/#organization`,
    name: "Cityline",
    url: siteOrigin(),
    logo: `${siteOrigin()}/brand/logo.svg`,
    telephone: contact.phone,
    email: contact.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: contact.address,
      addressCountry: "AZ",
    },
  };
  return (
    <div className="original-site">
      <a className="skip" href="#content">
        Məzmuna keç
      </a>
      <Header locale={locale} path={path} settings={contact} />
      <main id="content" className={path ? "shell" : "original-main"}>
        {path ? (
          <nav className="breadcrumb" aria-label="Səhifə yolu">
            <Link href={`/${locale}`}>{l.home}</Link>
            <span>/</span>
            <span lang="az">{entry.title.az}</span>
          </nav>
        ) : null}
        {path && !seo.ready && locale !== "az" ? (
          <p className="fallback-note" lang="az">
            Bu səhifənin tərcüməsi hazırlanır. Azərbaycan dilində məzmun
            göstərilir.
          </p>
        ) : null}
        <div>
          <Composition
            path={path}
            locale={locale}
            displayLocale={seo.displayLocale}
            page={builderPage(entry)}
            snapshot={snapshot}
          />
        </div>
        {!path && !seo.ready && locale !== "az" ? (
          <p className="fallback-note" lang="az">
            Bu səhifənin tərcüməsi hazırlanır. Azərbaycan dilində məzmun
            göstərilir.
          </p>
        ) : null}
        {typeof entry.payload.image === "string" ? (
          <div className="article-gallery">
            {builderPage(entry).sections.find(s=>s.type === "hero")?.props.image !== entry.payload.image ? <img
              src={entry.payload.image}
              alt={String(
                (entry.payload.imageAlt as { az?: string } | undefined)?.az ??
                  entry.title.az,
              )}
              width="720"
              height="752"
              loading="lazy"
            /> : null}
            {Array.isArray(entry.payload.gallery)
              ? entry.payload.gallery.map((item, index) => {
                  const image = item as { url?: string; alt?: string };
                  return typeof image.url === "string" ? (
                    <img
                      key={image.url + index}
                      src={image.url}
                      alt={image.alt ?? entry.title.az}
                      width="720"
                      height="752"
                      loading="lazy"
                    />
                  ) : null;
                })
              : null}
          </div>
        ) : null}
        {publishedAt ? (
          <p className="published-date" lang="az">
            Yayımlanıb:{" "}
            <time dateTime={publishedAt}>
              {publishedAt.slice(0, 10).split("-").reverse().join(".")}
            </time>
          </p>
        ) : null}
        {path ? (
          <section className="join-banner" lang="az">
            <div>
              <p className="eyebrow">DAHA YAXŞI BAĞLANTIYA BİR ADDIM</p>
              <h2>Cityline-a qoşulun.</h2>
              <p>İnternetin keyfiyyətindən həzz alın.</p>
            </div>
            <Link className="button light" href={`/${locale}/elaqe`}>
              Əlaqə saxlayın ↗
            </Link>
          </section>
        ) : null}
      </main>
      <Footer locale={locale} settings={contact} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJson(schema) }}
      />
      {path ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJson({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Cityline",
                  item: siteOrigin() + canonicalPath("", seo.displayLocale),
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: entry.title[seo.displayLocale] ?? entry.title.az,
                  item: siteOrigin() + seo.canonical,
                },
              ],
            }),
          }}
        />
      ) : null}
      {entry.typeKey === "cityline.post" && publishedAt ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJson({
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: entry.title[seo.displayLocale] ?? entry.title.az,
              datePublished: publishedAt,
              inLanguage: seo.displayLocale,
              mainEntityOfPage: siteOrigin() + seo.canonical,
              publisher: { "@id": `${siteOrigin()}/#organization` },
              ...(typeof entry.payload.image === "string"
                ? { image: siteOrigin() + entry.payload.image }
                : {}),
            }),
          }}
        />
      ) : null}
    </div>
  );
}
