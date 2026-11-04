import {
  canonicalPath,
  siteOrigin,
  escapeXml,
  locales,
} from "../../lib/content";
import { getContentSnapshot } from "../../lib/repository";
import { entryReady } from "../../lib/seo";
export const dynamic = "force-dynamic";
export async function GET() {
  let snapshot;
  try {
    snapshot = await getContentSnapshot();
  } catch {
    return new Response("Published content unavailable", {
      status: 503,
      headers: { "Retry-After": "60" },
    });
  }
  const urls = snapshot.entries
    .filter((e) => e.payload.builderPage)
    .flatMap((entry) =>
      locales
        .filter((locale) => entryReady(entry, locale, snapshot))
        .map(
          (locale) =>
            `<url><loc>${escapeXml(siteOrigin() + canonicalPath(entry.slug, locale))}</loc></url>`,
        ),
    )
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
