import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
const access = JSON.parse(
  await readFile(
    new URL("../.cache/test-access.json", import.meta.url),
    "utf8",
  ),
);
const origin = "http://localhost:5273";
let cookie = "";
async function call(path, { method = "GET", body, etag } = {}) {
  return fetch(origin + "/api/v1" + path, {
    method,
    headers: {
      origin,
      ...(cookie ? { cookie } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(etag ? { "If-Match": etag } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
assert.equal((await fetch(origin)).status, 200);
assert.equal((await call("/me")).status, 401);
const login = await call("/auth/sign-in/email", {
  method: "POST",
  body: access.owner,
});
assert.equal(login.status, 200);
const raw = login.headers.getSetCookie();
assert.ok(raw.some((v) => v.includes("HttpOnly")));
cookie = raw.map((v) => v.split(";")[0]).join("; ");
const me = await call("/me");
assert.equal(me.status, 200);
assert.equal((await me.json()).user.id, access.ownerId);
let s = await call("/settings");
const original = await s.json();
const oldTag = s.headers.get("etag");
assert.ok(oldTag);
const changed = await call("/settings", {
  method: "PATCH",
  etag: oldTag,
  body: { siteName: "Yerli yoxlama", enabledLocales: ["az", "en"] },
});
assert.equal(changed.status, 200);
assert.equal(
  (
    await call("/settings", {
      method: "PATCH",
      etag: oldTag,
      body: { siteName: "Stale" },
    })
  ).status,
  412,
);
assert.equal(
  (await call("/settings", { method: "PATCH", body: { siteName: "Missing" } }))
    .status,
  428,
);
let latest = await call("/settings");
assert.equal(
  (
    await call("/settings", {
      method: "PATCH",
      etag: latest.headers.get("etag"),
      body: {
        siteName: original.siteName,
        enabledLocales: original.enabledLocales,
      },
    })
  ).status,
  200,
);
const owner = await call("/admins/" + access.ownerId);
assert.equal(
  (
    await call("/admins/" + access.ownerId, {
      method: "PATCH",
      etag: owner.headers.get("etag"),
      body: { active: false },
    })
  ).status,
  409,
);
const email = `qa-${randomBytes(5).toString("hex")}@example.test`;
const pw = randomBytes(24).toString("hex");
const created = await call("/admins", {
  method: "POST",
  body: { name: "HTTP yoxlama", email, password: pw },
});
assert.equal(created.status, 201);
const admin = await created.json();
assert.ok(!("password" in admin));
assert.equal(
  (
    await call("/admins", {
      method: "POST",
      body: { name: "Dublikat", email, password: pw },
    })
  ).status,
  409,
);
const first = await call("/admins?limit=1");
const p = await first.json();
assert.ok(p.page.hasMore);
assert.ok(p.page.nextCursor);
const next = await call(
  "/admins?limit=1&cursor=" + encodeURIComponent(p.page.nextCursor),
);
assert.equal(next.status, 200);
assert.notEqual((await next.json()).items[0].id, p.items[0].id);
const detail = await call("/admins/" + admin.id);
assert.equal(
  (
    await call("/admins/" + admin.id, {
      method: "PATCH",
      etag: detail.headers.get("etag"),
      body: { name: "HTTP yenilənib", active: false },
    })
  ).status,
  200,
);
assert.equal((await call("/content-types")).status, 200);
assert.equal(
  (await call("/auth/sign-out", { method: "POST", body: {} })).status,
  200,
);
assert.equal((await call("/me")).status, 401);
console.log(
  "PASS: real HTTP Vite proxy → Nest/Fastify/BetterAuth/Drizzle/PGlite; cookie, me, settings/ETag412/428, last-admin409, create/duplicate/status, cursor, logout.",
);
