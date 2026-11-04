import { randomBytes } from "node:crypto";
import { writeFile, unlink } from "node:fs/promises";
import { createRequire } from "node:module";
const requireApi = createRequire(
  new URL("../../platform-api/package.json", import.meta.url),
);
const { PGlite } = requireApi("@electric-sql/pglite");
const { drizzle } = requireApi("drizzle-orm/pglite");
const { createApplication } = await import("../../platform-api/dist/app.js");
const { readConfig } = await import("../../platform-api/dist/config.js");
const { migrate } = await import("../../platform-api/dist/database/migrate.js");
const schema = await import("../../platform-api/dist/database/schema.js");
const engine = new PGlite();
const db = drizzle(engine, { schema });
await migrate(db);
const system = await createApplication(
  readConfig({
    NODE_ENV: "test",
    DATABASE_URL: "postgresql://test:test@localhost/test",
    AUTH_BASE_URL: "http://localhost:4100",
    ALLOWED_ORIGINS: "http://localhost:5173,http://127.0.0.1:5173",
    AUTH_SECRET: randomBytes(48).toString("hex"),
  }),
  db,
);
const owner = {
  email: "owner@example.test",
  password: randomBytes(24).toString("hex"),
};
await system.repository.bootstrap({ name: "Platforma sahibi", ...owner });
const login = await system.server.inject({
  method: "POST",
  url: "/api/v1/auth/sign-in/email",
  headers: { origin: "http://localhost:4100" },
  payload: owner,
});
const raw = login.headers["set-cookie"];
const cookie = (Array.isArray(raw) ? raw : [raw])
  .map((c) => c.split(";")[0])
  .join("; ");
const call = async (path, body) => {
  const r = await system.server.inject({
    method: "POST",
    url: "/api/v1" + path,
    headers: { origin: "http://localhost:4100", cookie },
    payload: body,
  });
  if (r.statusCode !== 201) throw Error("Fixture setup failed");
  return r.json();
};
const customer = await call("/customers", {
  displayName: "Fəridə",
  contacts: { email: "farida@example.test" },
  cooperationStatus: "active",
});
const ids = [];
for (const [name, slug] of [
  ["Cityline", "cityline"],
  ["GSP", "gsp"],
  ["IOTECH", "iotech"],
  ["GPS plus", "gps-plus"],
]) {
  ids.push(
    (
      await call("/projects", {
        customerId: customer.id,
        name,
        publicUrl: `https://${slug}.example.test`,
        cmsUrl: `https://cms.${slug}.example.test`,
        projectStatus: name === "Cityline" ? "in_progress" : "planned",
      })
    ).id,
  );
}
const farida = {
  email: "farida@example.test",
  password: randomBytes(24).toString("hex"),
};
await call(`/customers/${customer.id}/users`, {
  name: "Fəridə",
  ...farida,
  projectIds: ids,
});
const other = await call("/customers", { displayName: "QA müştərisi" });
const otherProject = await call("/projects", {
  customerId: other.id,
  name: "Ayrılmış layihə",
  publicUrl: "https://qa.example.test",
  cmsUrl: "https://cms.qa.example.test",
});
const access = new URL("../.test-access.json", import.meta.url);
await writeFile(
  access,
  JSON.stringify({
    owner,
    customer: farida,
    projectIds: ids,
    otherProjectId: otherProject.id,
  }),
  { mode: 0o600 },
);
await system.server.listen({ port: 4100, host: "127.0.0.1" });
console.log(
  "Test-only API ready at localhost:4100. Temporary access file created; no production persistence.",
);
async function close() {
  await unlink(access).catch(() => {});
  await system.app.close();
  await engine.close();
  process.exit(0);
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
