import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
const files = [];
const hash = (data) => createHash("sha256").update(data).digest("hex");
async function walk(base) {
  for (const item of await readdir(base, { withFileTypes: true })) {
    if (
      [
        "node_modules",
        "dist",
        "preview-dist",
        ".cache",
        "SOURCE-SNAPSHOT.json",
      ].includes(item.name) ||
      item.name.startsWith(".env")
    )
      continue;
    const file = path.join(base, item.name);
    if (item.isDirectory()) await walk(file);
    else
      files.push({
        path: path.relative(".", file).replaceAll("\\", "/"),
        sha256: hash(await readFile(file)),
      });
  }
}
await walk(".");
files.sort((a, b) => a.path.localeCompare(b.path));
const sha256 = hash(JSON.stringify(files));
await writeFile(
  "SOURCE-SNAPSHOT.json",
  JSON.stringify({ sha256, files }, null, 2) + "\n",
);
console.log(`Source snapshot: ${sha256}; ${files.length} files`);
