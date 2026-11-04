import { createApplication } from './app.js';
import { readConfig } from './config.js';
import { connectDatabase } from './database/connection.js';
async function main() {
  const config = readConfig(), connection = connectDatabase(config.DATABASE_URL);
  let app: Awaited<ReturnType<typeof createApplication>>['app'] | undefined, closing: Promise<void> | undefined;
  const close = () => closing ??= (async () => { try { await app?.close(); } finally { await connection.close(); } })();
  try {
    ({ app } = await createApplication(config, connection.db));
    const signal = () => { void close().catch(() => { process.exitCode = 1; }); };
    process.once('SIGTERM', signal); process.once('SIGINT', signal);
    await app.listen(config.PORT, config.HOST); console.info(`Local CMS API listening on port ${config.PORT}`);
  } catch (error) { await close(); throw error; }
}
main().catch(() => { console.error('CMS startup failed. Check local configuration and database availability.'); process.exitCode = 1; });
