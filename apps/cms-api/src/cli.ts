import { readConfig } from './config.js';
import { connectDatabase } from './database/connection.js';
import { migrate } from './database/migrate.js';
import { DrizzleCmsRepository } from './database/repository.js';
import { bootstrap } from './http/schemas.js';
async function main() {
  const config = readConfig(), connection = connectDatabase(config.DATABASE_URL);
  try {
    if (process.argv[2] === 'migrate') { await migrate(connection.db); console.info('Local CMS migration complete'); }
    else if (process.argv[2] === 'bootstrap') {
      const data = bootstrap.parse({ name: process.env.BOOTSTRAP_NAME, email: process.env.BOOTSTRAP_EMAIL, password: process.env.BOOTSTRAP_PASSWORD, siteName: process.env.BOOTSTRAP_SITE_NAME, centralCatalogRef: process.env.BOOTSTRAP_CATALOG_REF });
      await new DrizzleCmsRepository(connection.db).bootstrap(data); console.info('Local installation and first admin initialized');
    } else throw new Error('Unknown command');
  } finally { delete process.env.BOOTSTRAP_PASSWORD; await connection.close(); }
}
main().catch(() => { console.error('CMS operation failed. Check configuration, migration state and existing installation. No credentials were logged.'); process.exitCode = 1; });
