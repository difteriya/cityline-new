import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const base = new URL('../', import.meta.url);
const files = [];
async function walk(directory) {
  for (const item of await readdir(new URL(directory, base), { withFileTypes: true })) {
    const path = `${directory}${item.name}`;
    if (item.isDirectory()) await walk(`${path}/`); else files.push(path);
  }
}
for (const folder of ['src/', 'test/', 'test-support/', 'migrations/', 'scripts/']) await walk(folder);
files.push('package.json', 'package-lock.json', 'tsconfig.json', '.env.example', '.gitignore', 'README.md', 'BACKEND-CONTEXT.md', 'THIRD-PARTY.md', 'LICENSE-INVENTORY.json');
const entries = [];
for (const path of files.sort()) entries.push({ path, sha256: createHash('sha256').update(await readFile(new URL(path, base))).digest('hex') });
const sha256 = createHash('sha256').update(JSON.stringify(entries)).digest('hex');
await writeFile(new URL('SOURCE-SNAPSHOT.json', base), `${JSON.stringify({ sha256, entries }, null, 2)}\n`);
console.info(`Source snapshot: ${sha256}; ${entries.length} files`);
