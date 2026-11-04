import { readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
const root = path.resolve(".");
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
const licenses = [];
for (const [key, item] of Object.entries(lock.packages)) {
  if (!key) continue;
  let p;
  try {
    p = JSON.parse(
      await readFile(path.join(root, key, "package.json"), "utf8"),
    );
  } catch {
    continue;
  }
  licenses.push({
    name: p.name,
    version: p.version,
    license: p.license ?? item.license ?? "UNKNOWN",
    source: p.repository?.url ?? p.repository ?? null,
  });
}
licenses.sort((a, b) => a.name.localeCompare(b.name));
await writeFile(
  "LICENSE-INVENTORY.json",
  JSON.stringify(licenses, null, 2) + "\n",
);
const unsupported = licenses.filter(
  (x) =>
    ![
      "MIT",
      "ISC",
      "Apache-2.0",
      "BSD-2-Clause",
      "BSD-3-Clause",
      "0BSD",
      "BlueOak-1.0.0",
      "(MIT OR CC0-1.0)",
      "CC-BY-4.0",
      "MIT-0",
      "CC0-1.0",
      "MPL-2.0",
    ].includes(x.license),
);
console.log(
  "License inventory:",
  licenses.length,
  "installed packages; licenses needing explicit review:",
  unsupported.map((x) => `${x.name}: ${x.license}`).join(", ") || "none",
);
const files = [];
async function walk(base) {
  for (const item of await readdir(base, { withFileTypes: true })) {
    if (
      ["node_modules", "dist", ".npm-cache"].includes(item.name) ||
      item.name.startsWith(".env") ||
      item.name === ".test-access.json" ||
      item.name === "SOURCE-SNAPSHOT.json"
    )
      continue;
    const file = path.join(base, item.name);
    if (item.isDirectory()) await walk(file);
    else
      files.push({
        path: path.relative(root, file).replaceAll("\\", "/"),
        sha256: createHash("sha256")
          .update(await readFile(file))
          .digest("hex"),
      });
  }
}
await walk(root);
await walk(path.resolve("../../packages/ui"));
files.sort((a, b) => a.path.localeCompare(b.path));
await writeFile(
  "SOURCE-SNAPSHOT.json",
  JSON.stringify({ generatedAt: new Date().toISOString(), files }, null, 2) +
    "\n",
);
