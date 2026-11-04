import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { Database } from './connection.js';
export async function migrationChecksum() {
  const source = await readFile(new URL('../../migrations/0001_foundation.sql', import.meta.url), 'utf8');
  return { source, checksum: createHash('sha256').update(source).digest('hex') };
}
export async function checkMigrations(db: Database) {
  const expected = await allMigrations();
  const applied = await db.execute<{ id: string; checksum: string }>(sql`SELECT id, checksum FROM cms_migration`);
  if (applied.rows.length !== expected.length || expected.some(e=>!applied.rows.some(a=>a.id===e.id&&a.checksum===e.checksum))) throw new Error('CMS migration state mismatch');
}
async function allMigrations() {
  return Promise.all(['0001_foundation','0002_content'].map(async id=>{const source=await readFile(new URL(`../../migrations/${id}.sql`,import.meta.url),'utf8');return{id,source,checksum:createHash('sha256').update(source).digest('hex')};}));
}
export async function migrate(db: Database) {
  const expected = await allMigrations();
  await db.transaction(async tx => {
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS cms_migration (id text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    await tx.execute(sql`LOCK TABLE cms_migration IN EXCLUSIVE MODE`);
    const applied = await tx.execute<{ id: string; checksum: string }>(sql`SELECT id, checksum FROM cms_migration`);
    if(applied.rows.some(a=>!expected.some(e=>e.id===a.id&&e.checksum===a.checksum))) throw new Error('Applied migration checksum mismatch');
    for(const migration of expected){
      if(applied.rows.some(a=>a.id===migration.id))continue;
      for(const statement of migration.source.split(';').map(s=>s.trim()).filter(Boolean))await tx.execute(sql.raw(statement));
      await tx.execute(sql`INSERT INTO cms_migration(id,checksum) VALUES (${migration.id},${migration.checksum})`);
    }
  });
}
