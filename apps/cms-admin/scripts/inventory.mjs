import { readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
const hash = (data) => createHash("sha256").update(data).digest("hex");
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
const own = JSON.parse(await readFile("package.json", "utf8"));
const allow = new Set([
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
  "(MIT AND Zlib)",
]);
const entries = [];
let review = 0;
for (const [folder, locked] of Object.entries(lock.packages)) {
  if (!folder) continue;
  let metadata;
  try {
    metadata = JSON.parse(
      await readFile(path.join(folder, "package.json"), "utf8"),
    );
  } catch {}
  const license = metadata?.license ?? locked.license ?? "UNKNOWN";
  const licenseFiles = [];
  if (metadata) {
    for (const file of await readdir(folder)) {
      if (/^(licen[sc]e|notice|copying)(\.|$)/i.test(file)) {
        const filePath = path.join(folder, file);
        try {
          licenseFiles.push({ file, sha256: hash(await readFile(filePath)) });
        } catch {}
      }
    }
  }
  const firstParty =
    ["../../packages/page-builder", "../../packages/page-renderer"].includes(
      folder,
    ) ||
    ([
      "node_modules/@cityline/page-builder",
      "node_modules/@cityline/page-renderer",
    ].includes(folder) &&
      locked.link === true);
  if (!allow.has(license) && !(firstParty && license === "UNLICENSED"))
    review++;
  entries.push({
    path: folder,
    name: metadata?.name ?? folder.split("node_modules/").at(-1),
    version: locked.version,
    license,
    installed: !!metadata,
    integrity: locked.integrity ?? null,
    source: metadata?.repository?.url ?? metadata?.repository ?? null,
    licenseFiles,
  });
}
entries.sort((a, b) => a.path.localeCompare(b.path));
const direct = [];
for (const [name, pin] of Object.entries({
  ...own.dependencies,
  ...own.devDependencies,
})) {
  const pkg = JSON.parse(
    await readFile(`node_modules/${name}/package.json`, "utf8"),
  );
  const firstParty =
    ["@cityline/page-builder", "@cityline/page-renderer"].includes(name) &&
    pin === "file:../../packages/" + name.split("/")[1] &&
    lock.packages["node_modules/" + name]?.link === true;
  if (!firstParty && (pkg.version !== pin || !/^\d+\.\d+\.\d+$/.test(pin)))
    throw Error("Direct version mismatch");
  direct.push({
    name,
    version: pin,
    license: pkg.license,
    metadataSha256: hash(await readFile(`node_modules/${name}/package.json`)),
  });
}
await writeFile(
  "LICENSE-INVENTORY.json",
  JSON.stringify(
    {
      lockSha256: hash(await readFile("package-lock.json")),
      direct,
      packages: entries,
      reviewRequired: review,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `License inventory: ${entries.length} locked, ${entries.filter((e) => e.installed).length} installed, ${direct.length} exact direct; ${review} declarations require review.`,
);
if (review) {
  console.log(
    entries
      .filter((e) => !allow.has(e.license))
      .map((e) => ({ name: e.name, license: e.license })),
  );
  process.exitCode = 1;
}
