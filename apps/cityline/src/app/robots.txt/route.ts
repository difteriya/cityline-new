import { indexEnabled, siteOrigin } from "../../lib/content";
export function GET() {
  return new Response(
    `User-agent: *\n${indexEnabled() ? "Allow: /\nDisallow: /api/" : "Disallow: /"}\nSitemap: ${siteOrigin()}/sitemap.xml\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
