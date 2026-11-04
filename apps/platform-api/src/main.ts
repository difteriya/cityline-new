import { createApplication } from './app.js';
import { readConfig } from './config.js';
import { connectDatabase } from './database/connection.js';
async function main() {
  const config = readConfig();
  const connection = connectDatabase(config.DATABASE_URL);
  let app: Awaited<ReturnType<typeof createApplication>>['app'] | undefined;
  let closing: Promise<void> | undefined;
  const close = () => closing ??= (async () => {
    try { await app?.close(); } finally { await connection.close(); }
  })();
  try {
    ({ app } = await createApplication(config, connection.db));
    // One lifecycle owner; no duplicate Nest signal hooks.
    const onSignal = () => { void close().catch(() => { process.exitCode = 1; }); };
    process.once('SIGTERM', onSignal); process.once('SIGINT', onSignal);
    await app.listen(config.PORT, config.HOST);
    console.info(`Platform API listening on port ${config.PORT}`);
  } catch (error) { await close(); throw error; }
}
main().catch(() => { console.error('Platform API startup failed. Check configuration and database availability.'); process.exitCode = 1; });
