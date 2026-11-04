import migration from "../content/migration.json";
import type { Locale } from "../../../../modules/cityline/content";
export const locales = ["az", "ru", "en"] as const;
export const labels = {
  az: {
    home: "Ana səhifə",
    services: "Xidmətlərimiz",
    tariffs: "Tariflər",
    about: "Haqqımızda",
    contact: "Əlaqə",
    blog: "Bloq",
    account: "Şəxsi kabinet",
    menu: "Menyu",
    call: "Zəng edin",
    tech: "Texniki işlər",
    compare: "Müqayisə et",
  },
  ru: {
    home: "Главная",
    services: "Услуги",
    tariffs: "Тарифы",
    about: "О нас",
    contact: "Контакты",
    blog: "Блог",
    account: "Личный кабинет",
    menu: "Меню",
    call: "Позвонить",
    tech: "Технические работы",
    compare: "Сравнить",
  },
  en: {
    home: "Home",
    services: "Services",
    tariffs: "Tariffs",
    about: "About us",
    contact: "Contact",
    blog: "Blog",
    account: "My account",
    menu: "Menu",
    call: "Call us",
    tech: "Technical works",
    compare: "Compare",
  },
};
export const services = [
  {
    slug: "internet-xidmeti",
    title: "İnternet xidməti",
    icon: "↗",
    description:
      "Sürətli və limitsiz internet bağlantısı ilə ev və ofis üçün yüksək keyfiyyətli aylıq internet xidmətləri. Fiber-optik texnologiya və 24/7 texniki dəstək.",
  },
  {
    slug: "iptv",
    title: "IPTV",
    icon: "▷",
    description:
      "250+ HD və Full HD kanal, geri sarma və pauzalama funksiyaları ilə interaktiv IPTV təcrübəsi. Ailə üçün zəngin və təhlükəsiz məzmun seçimi.",
  },
  {
    slug: "reqemsal-tv",
    title: "Rəqəmsal TV",
    icon: "▣",
    description:
      "Yerli və xarici kanalları yüksək görüntü və səs keyfiyyəti ilə izləyin. Analoqdan fərqli olaraq sabit və parlaq yayım təcrübəsi yaşayın.",
  },
  {
    slug: "telefoniya",
    title: "Telefoniya",
    icon: "⌁",
    description:
      "İnternet üzərindən sabit və sərfəli səsli əlaqə. VoIP texnologiyası, zəng yönləndirmə və IVR dəstəyi ilə fərdi və korporativ həllər.",
  },
  {
    slug: "hostinq",
    title: "Hostinq",
    icon: "⊞",
    description:
      "SSD əsaslı sürətli və etibarlı veb hosting həlləri. Şəxsi bloqlardan biznes saytlarına qədər fərqli paketlər və 7/24 texniki dəstək.",
  },
];
export const contact = {
  phone: "+994123100066",
  mobile: "+994774100066",
  email: "info@cityline.az",
  support: "support@cityline.az",
  address: "C. Məmmədquluzadə küç., ev 85, məhəllə 254A",
  account: "https://vcc.cityline.az:9443/",
};
export const nav = [
  ["xidmetler", "services"],
  ["tarifler", "tariffs"],
  ["about-us", "about"],
  ["blog", "blog"],
  ["elaqe", "contact"],
] as const;
export const specialPages = {
  "": "Sürətli, sərfəli və etibarlı internet xidməti",
  tarifler: "Sərfəli və şəffaf internet tarifləri",
  xidmetler: "Xidmətlərimiz",
  elaqe: "7/24 sizin xidmətinizdə",
  blog: "Cityline xəbərləri",
  "texniki-isler": "Texniki işlər",
  kampaniyalar: "Kampaniyalar",
};
export const records = migration;
export function getPage(path: string) {
  return records.find((r) => r.path === `/${path}`);
}
export function pageTitle(path: string) {
  return (
    specialPages[path as keyof typeof specialPages] ?? getPage(path)?.title
  );
}
export function canonicalPath(path: string, locale: Locale = "az") {
  return `/${locale}${path ? "/" + path : ""}`;
}
export function translationReady(locale: Locale) {
  return locale === "az";
}
export function siteOrigin() {
  const configured = process.env.CITYLINE_SITE_ORIGIN;
  if (!configured) return "https://cityline.az";
  const u = new URL(configured);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.pathname !== "/" ||
    u.search ||
    u.hash ||
    ["localhost", "127.0.0.1"].includes(u.hostname)
  )
    throw new Error("CITYLINE_SITE_ORIGIN requires a public HTTPS origin");
  return u.origin;
}
export function indexEnabled() {
  return (
    process.env.CITYLINE_INDEXING === "production" &&
    process.env.CITYLINE_SITE_ORIGIN !== undefined
  );
}
export function pageSeo(path: string, locale: Locale) {
  const title = pageTitle(path);
  if (!title) return undefined;
  const ready = translationReady(locale);
  return {
    title: `${title} | Cityline`,
    description:
      path === "tarifler"
        ? "Cityline internet və internet + TV tarifləri. Paketləri, sürətləri və aylıq qiymətləri müqayisə edin."
        : `${title}. Cityline internet, televiziya və telefoniya xidmətləri. Əlaqə: 012 310 00 66.`,
    canonical: canonicalPath(path, ready ? locale : "az"),
    alternates: { az: canonicalPath(path) },
    index: indexEnabled() && ready,
    ready,
  };
}
export const readyPaths = () => [
  ...Object.keys(specialPages),
  ...records.map((r) => r.path.slice(1)),
];
export const escapeXml = (s: string) =>
  s.replace(
    /[<>&'\"]/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        "'": "&apos;",
        '"': "&quot;",
      })[c]!,
  );
export const safeJson = (v: unknown) =>
  JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
