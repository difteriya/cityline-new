import { randomBytes } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { createRequire } from "node:module";
const requireApi = createRequire(
  new URL("../../cms-api/package.json", import.meta.url),
);
const { PGlite } = requireApi("@electric-sql/pglite");
const { drizzle } = requireApi("drizzle-orm/pglite");
const { createApplication } = await import("../../cms-api/dist/app.js");
const { readConfig } = await import("../../cms-api/dist/config.js");
const { migrate } = await import("../../cms-api/dist/database/migrate.js");
const schema = await import("../../cms-api/dist/database/schema.js");
const engine = new PGlite();
const db = drizzle(engine, { schema });
await migrate(db);
const system = await createApplication(
  readConfig({
    NODE_ENV: "test",
    DATABASE_URL: "postgresql://test:test@localhost/cms_ui_test",
    AUTH_BASE_URL: "http://localhost:4200",
    ALLOWED_ORIGINS: "http://localhost:5273,http://127.0.0.1:5273",
    AUTH_SECRET: randomBytes(48).toString("hex"),
    CMS_COOKIE_PREFIX: "cms-ui-test",
  }),
  db,
);
const owner = {
  email: "operator@example.test",
  password: randomBytes(24).toString("hex"),
};
const boot = await system.repository.bootstrap({
  name: "Yerli operator",
  ...owner,
  siteName: "Nümunə sayt",
});
await mkdir(new URL("../.cache/", import.meta.url), { recursive: true });
const access = new URL("../.cache/test-access.json", import.meta.url);
await writeFile(
  access,
  JSON.stringify({
    owner,
    ownerId: boot.admin.id,
    installationId: boot.installation.id,
  }),
  { mode: 0o600 },
);
await system.server.listen({ port: 4200, host: "127.0.0.1" });
console.log(
  "Ephemeral CMS API ready:4200; local test access file created. No production data.",
);
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await unlink(access).catch(() => {});
  await system.app.close();
  await engine.close();
  process.exit(0);
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
