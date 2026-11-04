import { beforeAll, afterAll, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { randomBytes, randomUUID } from "node:crypto";
import { createSection } from "@cityline/page-renderer";
import { createApplication } from "../dist/app.js";
import { readConfig } from "../dist/config.js";
import { migrate } from "../dist/database/migrate.js";
import * as schema from "../dist/database/schema.js";
import type { Database } from "../dist/database/connection.js";
const origin = "http://localhost:4201";
let engine: PGlite;
let system: Awaited<ReturnType<typeof createApplication>>;
let cookie = "";
let sequence = 0;
const definition = {
  typeKey: "test.page",
  label: "Səhifə",
  builder: true,
  validate: (payload: unknown) => {
    if (!payload || typeof payload !== "object") throw Error("object");
  },
};
const draft = () => ({
  typeKey: "test.page",
  slug: "sehife-" + randomUUID(),
  title: { az: "AZ başlıq", ru: "RU заголовок", en: "EN title" },
  payload: {
    builderPage: {
      builderSchemaVersion: 1,
      pageId: randomUUID(),
      sections: [createSection("hero")],
    },
  },
  localeApprovals: { az: true, ru: true, en: true },
});
async function call(
  method: "GET" | "POST" | "PATCH",
  path: string,
  payload?: unknown,
  etag?: string,
  authenticated = true,
) {
  return system.server.inject({
    method,
    url: "/api/v1" + path,
    remoteAddress: "192.0.2." + ((++sequence % 240) + 1),
    headers: {
      origin,
      "content-type": "application/json",
      ...(authenticated ? { cookie } : {}),
      ...(etag ? { "if-match": etag } : {}),
    },
    ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }),
  });
}
beforeAll(async () => {
  engine = new PGlite();
  const db = drizzle(engine, { schema }) as unknown as Database;
  await migrate(db);
  await migrate(db);
  system = await createApplication(
    readConfig({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://test:test@localhost/content",
      AUTH_BASE_URL: origin,
      ALLOWED_ORIGINS: origin,
      AUTH_SECRET: randomBytes(48).toString("hex"),
    }),
    db,
    [definition],
  );
  const password = randomBytes(24).toString("hex");
  await system.repository.bootstrap({
    name: "Content test",
    email: "content@example.test",
    password,
    siteName: "Content",
  });
  const login = await call("POST", "/auth/sign-in/email", {
    email: "content@example.test",
    password,
  });
  expect(login.statusCode).toBe(200);
  const raw = login.headers["set-cookie"];
  cookie = (Array.isArray(raw) ? raw : [raw!])
    .map((c) => c.split(";")[0])
    .join("; ");
}, 120000);
afterAll(async () => {
  await system?.app.close();
  await engine?.close();
});
it("does not expose draft, and later draft edits cannot change the public immutable snapshot", async () => {
  const input = draft();
  const created = await call("POST", "/entries", input);
  expect(created.statusCode, created.body).toBe(201);
  const id = created.json().id;
  expect(
    (
      await call(
        "GET",
        "/public/entries?slug=" + input.slug,
        undefined,
        undefined,
        false,
      )
    ).json().items,
  ).toHaveLength(0);
  const published = await call(
    "POST",
    "/entries/" + id + "/publish",
    {},
    created.headers.etag as string,
  );
  expect(published.statusCode, published.body).toBe(201);
  const changed = { ...input, title: { ...input.title, az: "Yeni AZ" } };
  const edited = await call(
    "PATCH",
    "/entries/" + id,
    changed,
    published.headers.etag as string,
  );
  expect(edited.statusCode).toBe(200);
  expect(edited.json().localeApprovals).toEqual({
    az: true,
    ru: false,
    en: false,
  });
  const live = (
    await call(
      "GET",
      "/public/entries?slug=" + input.slug,
      undefined,
      undefined,
      false,
    )
  ).json().items[0];
  expect(live.title.az).toBe("AZ başlıq");
  expect(live).not.toHaveProperty("draft");
  expect(live).not.toHaveProperty("actorId");
  const republished = await call(
    "POST",
    "/entries/" + id + "/publish",
    {},
    edited.headers.etag as string,
  );
  expect(republished.statusCode).toBe(201);
  expect(
    (await call("GET", "/public/entries?slug=" + input.slug)).json().items[0]
      .title.az,
  ).toBe("Yeni AZ");
});
it("serializes concurrent saves with one stale ETag conflict and requires preconditions", async () => {
  const input = draft();
  const created = await call("POST", "/entries", input);
  const path = "/entries/" + created.json().id;
  expect((await call("PATCH", path, input)).statusCode).toBe(428);
  const results = await Promise.all([
    call(
      "PATCH",
      path,
      { ...input, title: { az: "A" } },
      created.headers.etag as string,
    ),
    call(
      "PATCH",
      path,
      { ...input, title: { az: "B" } },
      created.headers.etag as string,
    ),
  ]);
  expect(results.map((r) => r.statusCode).sort()).toEqual([200, 412]);
});
it("unpublishes without losing history and restoring an older revision only updates the draft", async () => {
  const input = draft();
  const created = await call("POST", "/entries", input);
  const path = "/entries/" + created.json().id;
  const pub = await call(
    "POST",
    path + "/publish",
    {},
    created.headers.etag as string,
  );
  const revision = pub.json().publishedRevisionId;
  const unpub = await call(
    "POST",
    path + "/unpublish",
    {},
    pub.headers.etag as string,
  );
  expect(
    (await call("GET", "/public/entries?slug=" + input.slug)).json().items,
  ).toHaveLength(0);
  const restored = await call(
    "POST",
    path + "/restore",
    { revisionId: revision },
    unpub.headers.etag as string,
  );
  expect(restored.statusCode).toBe(201);
  expect(restored.json().publishedRevisionId).toBeNull();
  expect((await call("GET", path + "/revisions")).json().items).toHaveLength(1);
});
it("blocks unauthorized writes, unknown types, prototype keys and unsafe builder URLs", async () => {
  expect(
    (await call("POST", "/entries", draft(), undefined, false)).statusCode,
  ).toBe(401);
  expect(
    (await call("POST", "/entries", { ...draft(), typeKey: "unknown.type" }))
      .statusCode,
  ).toBe(422);
  const bad = draft();
  bad.payload.builderPage.sections[0]!.props.href = "javascript:alert(1)";
  expect((await call("POST", "/entries", bad)).statusCode).toBe(422);
  const poison = JSON.parse(
    JSON.stringify(draft()).replace(
      '"payload":{',
      '"payload":{"__proto__":{"x":1},',
    ),
  );
  expect((await call("POST", "/entries", poison)).statusCode).toBe(400);
});
it("does not change the public slug until publish, and duplicate slugs fail without SQL leaks", async () => {
  const input = draft();
  const created = await call("POST", "/entries", input);
  const path = "/entries/" + created.json().id;
  const pub = await call(
    "POST",
    path + "/publish",
    {},
    created.headers.etag as string,
  );
  const saved = await call(
    "PATCH",
    path,
    { ...input, slug: input.slug + "-new" },
    pub.headers.etag as string,
  );
  expect(saved.statusCode).toBe(200);
  expect(
    (await call("GET", "/public/entries?slug=" + input.slug)).json().items,
  ).toHaveLength(1);
  expect(
    (await call("GET", "/public/entries?slug=" + input.slug + "-new")).json()
      .items,
  ).toHaveLength(0);
  const duplicate = await call("POST", "/entries", {
    ...input,
    slug: input.slug + "-new",
  });
  expect(duplicate.statusCode).toBe(409);
  expect(duplicate.body).not.toMatch(/INSERT|constraint|stack/);
});
