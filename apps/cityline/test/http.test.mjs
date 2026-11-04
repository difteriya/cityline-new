import test from "node:test";
import assert from "node:assert/strict";
const origin = process.env.CITYLINE_TEST_ORIGIN ?? "http://127.0.0.1:5473";

test("all inner published pages render an editable hero image and keep one H1; home keeps its slider", async () => {
  const cms = process.env.CITYLINE_CMS_ORIGIN ?? 'http://127.0.0.1:4201';
  const entries=[];
  let offset=0;
  while(offset!==null){
    const response=await fetch(`${cms}/api/v1/public/entries?offset=${offset}`);
    assert.equal(response.status,200);
    const data=await response.json();entries.push(...data.items);offset=data.nextOffset;
  }
  const pages=entries.filter(e=>e.slug&&e.payload.builderPage);
  assert.ok(pages.length>=19);
  for(const entry of pages){
    const response=await fetch(`${origin}/az/${entry.slug}`);
    assert.equal(response.status,200,entry.slug);
    const html=await response.text();
    assert.match(html,/<img[^>]+class="[^"]*pr-hero-image/,entry.slug);
    assert.equal((html.match(/<h1\b/g)??[]).length,1,entry.slug);
    assert.doesNotMatch(html,/Səhifə göstərilə bilmir|Dəstəklənməyən bölmə/,entry.slug);
  }
  const home=await(await fetch(`${origin}/az`)).text();
  assert.match(home,/cl-slider/);assert.doesNotMatch(home,/pr-hero-image/);
  const smart=await(await fetch(`${origin}/az/tarif/smart-home`)).text();
  const smartEntry=entries.find(e=>e.slug==='tarif/smart-home');
  for(const image of smartEntry?.payload.gallery??[]) assert.ok(smart.includes(image.url));
  assert.equal((smart.match(/<img\b[^>]*src="\/brand\/content-2638\.jpeg"/g)??[]).length,1);
});
test("root and legacy routes redirect to AZ canonical routes", async () => {
  for (const [from, to] of [
    ["/", "/az"],
    ["/tarifler", "/az/tarifler"],
    ["/xidmetlerimiz/iptv", "/az/xidmetlerimiz/iptv"],
  ]) {
    const r = await fetch(origin + from, { redirect: "manual" });
    assert.equal(r.status, 308);
    assert.equal(new URL(r.headers.get("location"), origin).pathname, to);
  }
});
for (const locale of ["az", "ru", "en"])
  test(`${locale} SSR renders one H1, original tariffs and correct canonical`, async () => {
    const r = await fetch(`${origin}/${locale}/tarifler`);
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.match(html, new RegExp(`<html[^>]*lang="${locale}"`));
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
    for (const speed of [200, 300, 1000])
      assert.match(html, new RegExp(`>${speed}<`));
    assert.match(html, /https:\/\/cityline.az\/az\/tarifler/);
    if (locale !== "az") {
      assert.match(html, /noindex, follow/);
      assert.match(html, /tərcüməsi hazırlanır/);
      assert.doesNotMatch(html, new RegExp(`hrefLang="${locale}"`));
    }
    assert.doesNotMatch(html, /Səhifə göstərilə bilmir|Dəstəklənməyən bölmə/);
  });
test("unknown routes return actual 404 in every language", async () => {
  for (const locale of ["az", "ru", "en", "xx"])
    assert.equal(
      (await fetch(`${origin}/${locale}/unknown-not-a-page`)).status,
      404,
    );
  assert.equal((await fetch(origin + "/az/coverage-area")).status, 404);
});
test("staging robots disallows indexing and sitemap contains only published ready AZ pages", async () => {
  const robots = await (await fetch(origin + "/robots.txt")).text();
  assert.match(robots, /Disallow: \//);
  const response = await fetch(origin + "/sitemap.xml");
  assert.equal(response.status, 200);
  const xml = await response.text();
  assert.match(xml, /^<\?xml/);
  assert.match(xml, /<loc>https:\/\/cityline.az\/az<\/loc>/);
  assert.doesNotMatch(
    xml,
    /\/ru(?:\/|<)|\/en(?:\/|<)|coverage|privacy-policy|testimonials|localhost/,
  );
});
test("contact SSR exposes actual channels and creates no pretend lead form", async () => {
  const response = await fetch(origin + "/az/elaqe");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /mailto:info@cityline.az/);
  assert.match(html, /tel:\+994123100066/);
  assert.match(html, /vcc.cityline.az:9443/);
  assert.doesNotMatch(html, /<form\b/);
  const invalid = await fetch(origin + "/api/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(invalid.status, 404);
});
test("organization JSON-LD is parseable and contains no fabricated reviews", async () => {
  const html = await (await fetch(origin + "/az")).text();
  const raw = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  )?.[1];
  assert.ok(raw);
  const data = JSON.parse(raw);
  assert.equal(data["@type"], "Organization");
  assert.equal(data.name, "Cityline");
  assert.equal(data.telephone, "+994123100066");
  assert.equal(data.aggregateRating, undefined);
});
