/** Project-owned choices from the existing Cityline media library. No runtime defaults:
 * these values are copied into editable CMS hero fields by the explicit local migration. */
export function initialHeroImage(entry: {slug: string; title: {az: string}; payload: Record<string, unknown>}): {image: string; alt: string} | undefined {
  if (!entry.slug) return undefined;
  if (typeof entry.payload.image === "string" && entry.payload.image.startsWith("/brand/"))
    return {image: entry.payload.image, alt: entry.title.az};
  if (["xidmetlerimiz/iptv", "xidmetlerimiz/reqemsal-tv"].includes(entry.slug))
    return {image: "/original/iptv.webp", alt: "Cityline televiziya xidmətləri ilə evdə rahat izləmə"};
  if (["tarifler", "xidmetler", "about-us", "xidmetlerimiz/internet-xidmeti"].includes(entry.slug))
    return {image: "/original/slide-1.jpeg", alt: "Cityline interneti ilə noutbukdan istifadə"};
  return {image: "/original/features.webp", alt: "Evdən və ofisdən onlayn bağlantı"};
}
