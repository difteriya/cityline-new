import { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';
export type Database = NodePgDatabase<typeof schema>;
export function connectDatabase(url: string) {
  const pool = new Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5000, statement_timeout: 10000 });
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}
