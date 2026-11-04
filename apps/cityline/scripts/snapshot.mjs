import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
const digest = (data) => createHash("sha256").update(data).digest("hex");
const files = [];
const ignored = new Set([
  "node_modules",
  ".next",
  ".next-build",
  "dist",
  ".cache",
  ".data",
  "SOURCE-SNAPSHOT.json",
  "SOURCE-PROVENANCE.json",
  ".git",
  "tsconfig.tsbuildinfo",
]);
async function walk(base) {
  for (const item of await readdir(base, { withFileTypes: true })) {
    if (ignored.has(item.name) || item.name.startsWith(".env")) continue;
    const file = path.join(base, item.name);
    if (item.isDirectory()) await walk(file);
    else
      files.push({
        path: path.relative(".", file).replaceAll("\\", "/"),
        sha256: digest(await readFile(file)),
      });
  }
}
await walk(".");
await walk("../../modules/cityline");
files.sort((a, b) => a.path.localeCompare(b.path));
const manifest = {
  snapshotKind: "working-tree-sha256",
  generatedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
  },
  files,
};
await writeFile(
  "SOURCE-SNAPSHOT.json",
  JSON.stringify(manifest, null, 2) + "\n",
);
const sourceFiles = files.filter(
  (f) => f.path.startsWith("sources/") || f.path.startsWith("public/"),
);
const previous = JSON.parse(
  await readFile("sources/fetch-manifest.json", "utf8"),
);
const sources = [];
for (const file of sourceFiles) {
  const metadata = await stat(file.path);
  const fetched = previous.find((x) => file.path === "sources/" + x.file);
  sources.push({
    ...file,
    fetchedAt: fetched?.fetchedAt ?? metadata.mtime.toISOString(),
    url: fetched?.url ?? null,
    origin: "public-source-migration",
  });
}
await writeFile(
  "SOURCE-PROVENANCE.json",
  JSON.stringify(
    {
      sourceOrigin: "https://cityline.az",
      snapshotDate: "2026-10-17",
      fontSource: "https://github.com/google/fonts/tree/main/ofl/spacegrotesk",
      additionalFontSource: "https://github.com/google/fonts/tree/main/ofl/manrope",
      note: "null URL entries are local derivatives or assets whose mapping is in MIGRATION.md and media-*.json; technical work data comes from coordinator read-only WP inspection, never credentials.",
      files: sources,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `${files.length} source files hashed; ${sources.length} public source/asset hashes.`,
);
