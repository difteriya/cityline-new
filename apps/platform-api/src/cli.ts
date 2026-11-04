import { z } from 'zod';
import { readConfig } from './config.js';
import { connectDatabase } from './database/connection.js';
import { migrate } from './database/migrate.js';
import { DrizzlePlatformRepository } from './database/repository.js';
import { email, password } from './http/schemas.js';

async function main() {
  const config = readConfig(); const connection = connectDatabase(config.DATABASE_URL);
  try {
    if (process.argv[2] === 'migrate') {
      await migrate(connection.db); console.info('Migration complete');
    } else if (process.argv[2] === 'bootstrap') {
      const data = z.object({ name: z.string().trim().min(1).max(160), email, password }).parse({
        name: process.env.BOOTSTRAP_NAME, email: process.env.BOOTSTRAP_EMAIL, password: process.env.BOOTSTRAP_PASSWORD,
      });
      await new DrizzlePlatformRepository(connection.db).bootstrap(data);
      console.info('Owner initialized');
    } else throw new Error('Invalid CLI command');
  } finally {
    delete process.env.BOOTSTRAP_PASSWORD;
    await connection.close();
  }
}
main().catch(() => { console.error('Operation failed. Check configuration, migration state and whether owner already exists. No credentials were logged.'); process.exitCode = 1; });
