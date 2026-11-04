import { readFile, writeFile, access, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
const lock = JSON.parse(
  await readFile(new URL("../package-lock.json", import.meta.url), "utf8"),
);
const manifest = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);
const items = [];
for (const [location, entry] of Object.entries(lock.packages)) {
  if (!location) continue;
  let installed = false;
  try {
    await access(new URL(`../${location}/package.json`, import.meta.url));
    installed = true;
  } catch {}
  const firstParty =
    location === "../../packages/page-renderer" ||
    (location === "node_modules/@cityline/page-renderer" &&
      entry.link === true);
  items.push({
    package: location.split("node_modules/").at(-1),
    version: entry.version,
    license: entry.license ?? (firstParty ? "UNLICENSED" : "UNDECLARED"),
    installed,
    firstParty,
  });
}
items.sort((a, b) => a.package.localeCompare(b.package));
const allowed = new Set([
  "MIT",
  "ISC",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "0BSD",
  "BlueOak-1.0.0",
  "CC0-1.0",
  "(MIT OR CC0-1.0)",
  "MIT-0",
  "Python-2.0",
  "MPL-2.0",
]);
const unknown = items.filter(
  (item) =>
    !allowed.has(item.license) &&
    !(item.firstParty && item.license === "UNLICENSED"),
);
const directPackages = [];
for (const [name, pin] of Object.entries({
  ...manifest.dependencies,
  ...manifest.devDependencies,
})) {
  const location = `node_modules/${name}`;
  const installed = JSON.parse(
    await readFile(
      new URL(`../${location}/package.json`, import.meta.url),
      "utf8",
    ),
  );
  const localRenderer =
    name === "@cityline/page-renderer" &&
    pin === "file:../../packages/page-renderer" &&
    lock.packages[location]?.link === true;
  if (
    !localRenderer &&
    (installed.version !== pin || lock.packages[location]?.version !== pin)
  )
    throw new Error(`Dependency version mismatch: ${name}`);
  const licenseFiles = [];
  for (const file of await readdir(
    new URL(`../${location}/`, import.meta.url),
  )) {
    if (!/^(licen[sc]e|copying|notice)(\.|$)/i.test(file)) continue;
    const data = await readFile(
      new URL(`../${location}/${file}`, import.meta.url),
    );
    licenseFiles.push({
      path: `${location}/${file}`,
      sha256: createHash("sha256").update(data).digest("hex"),
    });
  }
  directPackages.push({
    package: name,
    version: installed.version,
    license: installed.license,
    source: installed.repository ?? null,
    licenseFiles,
  });
}
await writeFile(
  new URL("../LICENSE-INVENTORY.json", import.meta.url),
  `${JSON.stringify({ source: "Exact npm lockfile license declarations, installed direct package metadata and license-file hashes; optional OS packages included", directPackages, packages: items }, null, 2)}\n`,
);
console.info(
  `License inventory: ${items.length} locked packages; ${unknown.length} require review`,
);
if (unknown.length) {
  console.info(
    unknown
      .map((item) => `${item.package}@${item.version}: ${item.license}`)
      .join("\n"),
  );
  process.exitCode = 1;
}
