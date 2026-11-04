import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { Database } from './connection.js';

export async function migrate(db: Database) {
  const source = await readFile(new URL('../../migrations/0001_foundation.sql', import.meta.url), 'utf8');
  const checksum = createHash('sha256').update(source).digest('hex');
  await db.transaction(async tx => {
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS platform_migration (id text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    // Serializes multiple migration runners, including their initial state check.
    await tx.execute(sql`LOCK TABLE platform_migration IN EXCLUSIVE MODE`);
    const applied = await tx.execute<{ checksum: string }>(sql`SELECT checksum FROM platform_migration WHERE id='0001_foundation'`);
    if (applied.rows[0]) {
      if (applied.rows[0].checksum !== checksum) throw new Error('Applied migration checksum mismatch');
      return;
    }
    // This initial migration contains simple DDL only (no function bodies or semicolons in literals).
    for (const statement of source.split(';').map(s => s.trim()).filter(Boolean)) {
      await tx.execute(sql.raw(statement));
    }
    await tx.execute(sql`INSERT INTO platform_migration(id,checksum) VALUES ('0001_foundation', ${checksum})`);
  });
}
