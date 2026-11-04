import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { createApplication } from "../dist/app.js";
import { readConfig } from "../dist/config.js";
import { migrate } from "../dist/database/migrate.js";
import { validateDraft } from "../dist/content/model.js";
import type { Database } from "../dist/database/connection.js";
import * as schema from "../dist/database/schema.js";
import {
  contentDefinitions,
  migrationEntries,
} from "../../../modules/cityline/cms-seed.ts";

// Local development composition. Disk-backed PGlite survives a normal preview restart.
// Production uses the same API/repositories with a dedicated PostgreSQL connection.
await mkdir(new URL("../.cache/cityline/", import.meta.url), {
  recursive: true,
});
const engine = new PGlite(
  fileURLToPath(new URL("../.cache/cityline/database/", import.meta.url)),
);
const db = drizzle(engine, { schema }) as unknown as Database;
await migrate(db);
const accessPath = new URL("../.cache/cityline/access.json", import.meta.url);
let access: {
  owner: { email: string; password: string };
  secret: string;
  ownerId?: string;
};
try {
  access = JSON.parse(
    await (await import("node:fs/promises")).readFile(accessPath, "utf8"),
  );
} catch {
  access = {
    owner: {
      email: "cityline-admin@example.test",
      password: randomBytes(24).toString("hex"),
    },
    secret: randomBytes(48).toString("hex"),
  };
}
const system = await createApplication(
  readConfig({
    NODE_ENV: "test",
    HOST: "127.0.0.1",
    PORT: "4201",
    DATABASE_URL: "postgresql://local:local@localhost/cityline",
    AUTH_BASE_URL: "http://127.0.0.1:4201",
    AUTH_SECRET: access.secret,
    ALLOWED_ORIGINS: "http://127.0.0.1:5274,http://localhost:5274",
    CMS_COOKIE_PREFIX: "cms-cityline-dev",
  }),
  db,
  contentDefinitions,
);
try {
  const boot = await system.repository.bootstrap({
    ...access.owner,
    name: "Cityline operatoru",
    siteName: "Cityline",
  });
  access.ownerId = boot.admin.id;
  await writeFile(accessPath, JSON.stringify(access), { mode: 0o600 });
} catch (error) {
  if (!(
    error instanceof Error && error.message.includes("already initialized")
  ))
    throw error;
}
const actor = { id: access.ownerId!, role: "admin" as const };
const seedMarker = new URL(
  "../.cache/cityline/seed-complete.json",
  import.meta.url,
);
let seeded = false;
try {
  await (await import("node:fs/promises")).stat(seedMarker);
  seeded = true;
} catch {}
if (!seeded) {
  for (const entry of migrationEntries) {
    const { id, ...input } = entry;
    const draft = validateDraft(
      JSON.parse(JSON.stringify(input)),
      contentDefinitions,
    );
    try {
      await system.entries.get(id);
    } catch (error) {
      if ((error as { code?: string }).code !== "NOT_FOUND") throw error;
      await system.entries.create(actor, draft, id);
    }
  }
  for (const entry of migrationEntries) {
    const current = await system.entries.get(entry.id);
    if (!current.publishedRevisionId)
      await system.entries.mutate(actor, entry.id, current.version, "publish");
  }
  await writeFile(
    seedMarker,
    JSON.stringify({
      seededAt: new Date().toISOString(),
      entries: migrationEntries.length,
    }),
  );
}
await system.server.listen({ port: 4201, host: "127.0.0.1" });
console.log(
  "Cityline local CMS API:4201; persistent development DB. Test access file .cache/cityline/access.json.",
);
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await system.app.close();
  await engine.close();
  process.exit(0);
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
process.stdin.on("data", (data) => {
  if (data.toString().trim() === "stop") void close();
});
