import { readFile, writeFile, access } from 'node:fs/promises';
const lock = JSON.parse(await readFile(new URL('../package-lock.json', import.meta.url), 'utf8'));
const items = [];
for (const [location, entry] of Object.entries(lock.packages)) {
  if (!location) continue;
  let installed = false;
  try { await access(new URL(`../${location}/package.json`, import.meta.url)); installed = true; } catch {}
  items.push({ package: location.split('node_modules/').at(-1), version: entry.version, license: entry.license ?? 'UNDECLARED', installed });
}
items.sort((a, b) => a.package.localeCompare(b.package));
const allowed = new Set(['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'BlueOak-1.0.0', 'CC0-1.0', '(MIT OR CC0-1.0)', 'MIT-0', 'Python-2.0', 'MPL-2.0']);
const unknown = items.filter(item => !allowed.has(item.license));
await writeFile(new URL('../LICENSE-INVENTORY.json', import.meta.url), `${JSON.stringify({ source: 'npm package-lock declared licenses; optional platform packages included', packages: items }, null, 2)}\n`);
console.info(`License inventory: ${items.length} locked packages; ${unknown.length} require review`);
if (unknown.length) { console.info(unknown.map(item => `${item.package}@${item.version}: ${item.license}`).join('\n')); process.exitCode = 1; }
