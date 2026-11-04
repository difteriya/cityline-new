import fs from "node:fs";
const dec = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([a-f\d]+);/gi, (_, n) =>
      String.fromCodePoint(parseInt(n, 16)),
    )
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&hellip;/g, "…")
    .replace(/&[a-z]+;/g, " ");
const text = (s) =>
  dec(
    s
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<\/(?:p|h\d|li|div|section)>/gi, "\n")
      .replace(/<[^>]*>/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n\s*\n/g, "\n"),
  ).trim();
const read = (f) =>
  JSON.parse(fs.readFileSync("sources/" + f, "utf8").replace(/^\uFEFF/, ""));
const records = [
  ...read("tarif.json"),
  ...read("wp-json-wp-v2-posts-per-page-100.txt"),
].map((p) => ({
  id: String(p.id),
  path: decodeURI(new URL(p.link).pathname).replace(/\/$/, ""),
  title: text(p.title.rendered),
  paragraphs: text(p.content.rendered)
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean),
  date: p.date_gmt + "Z",
  modified: p.modified_gmt + "Z",
  source: p.link,
  images: [...p.content.rendered.matchAll(/<img[^>]*src="([^"]+)"/g)].map(
    (m) => m[1],
  ),
}));
const about = read("wp-json-wp-v2-pages-per-page-100.txt").find(
  (p) => p.slug === "about-us",
);
records.push({
  id: String(about.id),
  path: "/about-us",
  title: text(about.title.rendered),
  paragraphs: text(about.content.rendered)
    .split("IT Training 4U")[0]
    .split("\n")
    .map((x) => x.trim())
    .filter((x) => x && !x.includes("25 AZN") && x !== "Minimal tarif"),
  source: about.link,
  modified: about.modified_gmt + "Z",
  date: about.date_gmt + "Z",
  images: [],
});
for (const file of fs
  .readdirSync("sources")
  .filter((f) => /^xidmetlerimiz-.*\.html$/.test(f))) {
  const raw = fs.readFileSync("sources/" + file, "utf8");
  const title = text(raw.match(/<title>(.*?)<\/title>/s)?.[1] ?? "").replace(
    / [–-] Cityline$/,
    "",
  );
  let paragraphs = text(raw)
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const nav = paragraphs.lastIndexOf("Blog");
  if (nav >= 0) paragraphs = paragraphs.slice(nav + 1);
  const other = paragraphs.indexOf("DİGƏR XİDMƏTLƏRİMİZ");
  if (other >= 0) paragraphs.splice(other, 6);
  const end = paragraphs.findIndex(
    (x) =>
      /^\d+$/.test(x) ||
      /Victor James|Don't give up|Next Article|Cityline müştərilərinin/.test(x),
  );
  if (end >= 0) paragraphs = paragraphs.slice(0, end);
  const path =
    "/" +
    file.replace(".html", "").replace(/^xidmetlerimiz-/, "xidmetlerimiz/");
  records.push({
    id: file,
    path,
    title,
    paragraphs,
    source: "https://cityline.az" + path + "/",
    images: [],
  });
}
for (const r of records)
  r.fetchedAt = fs
    .statSync(
      "sources/" +
        (r.path.startsWith("/tarif/")
          ? "tarif.json"
          : r.path.startsWith("/uncategorized/")
            ? "wp-json-wp-v2-posts-per-page-100.txt"
            : r.path === "/about-us"
              ? "wp-json-wp-v2-pages-per-page-100.txt"
              : r.path.slice(1).replace("/", "-") + ".html"),
    )
    .mtime.toISOString();
const output = JSON.stringify(records, null, 2) + "\n";
fs.writeFileSync("../../modules/cityline/migration.json", output);
fs.writeFileSync("src/content/migration.json", output);
console.log("Migrated source records: " + records.length + "; no CMS writes.");
