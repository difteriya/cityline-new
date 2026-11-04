import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const access = JSON.parse(
  await readFile(new URL("../.test-access.json", import.meta.url), "utf8"),
);
const base = "http://127.0.0.1:5173/api/v1";
async function call(path, { method = "GET", body, cookie, etag } = {}) {
  const r = await fetch(base + path, {
    method,
    headers: {
      Origin: "http://127.0.0.1:5173",
      ...(cookie ? { cookie } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(etag ? { "If-Match": etag } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { r, data: await r.json() };
}
async function login(identity) {
  const { r, data } = await call("/auth/sign-in/email", {
    method: "POST",
    body: identity,
  });
  assert.equal(r.status, 200);
  assert.equal("token" in data, false);
  return r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}
const owner = await login(access.owner),
  customer = await login(access.customer);
assert.equal((await call("/me", { cookie: owner })).data.role, "superadmin");
const listing = await call("/customer/projects", { cookie: customer });
assert.equal(listing.r.status, 200);
assert.equal(listing.data.items.length, 4);
for (const p of listing.data.items)
  assert.deepEqual(
    Object.keys(p).sort(),
    ["id", "name", "publicUrl", "cmsUrl", "connectionSummary"].sort(),
  );
assert.equal(
  (
    await call(`/customer/projects/${access.otherProjectId}`, {
      cookie: customer,
    })
  ).r.status,
  404,
);
assert.equal((await call("/customers", { cookie: customer })).r.status, 403);
const created = await call("/customers", {
  method: "POST",
  cookie: owner,
  body: { displayName: "Integration fixture" },
});
assert.equal(created.r.status, 201);
const id = created.data.id,
  tag = created.r.headers.get("etag");
const updated = await call(`/customers/${id}`, {
  method: "PATCH",
  cookie: owner,
  etag: tag,
  body: { displayName: "Updated fixture" },
});
assert.equal(updated.r.status, 200);
assert.equal(
  (
    await call(`/customers/${id}`, {
      method: "PATCH",
      cookie: owner,
      etag: tag,
      body: { displayName: "Stale" },
    })
  ).r.status,
  412,
);
assert.equal(
  (
    await call(`/customers/${id}`, {
      method: "PATCH",
      cookie: owner,
      body: { displayName: "No version" },
    })
  ).r.status,
  428,
);
await call("/auth/sign-out", { method: "POST", cookie: customer, body: {} });
assert.equal((await call("/me", { cookie: customer })).r.status, 401);
await call("/auth/sign-out", { method: "POST", cookie: owner, body: {} });
console.log(
  "PASS: real Vite proxy + Fastify/BetterAuth/Drizzle/PGlite integration: cookie auth, role scope, DTO allowlist, cross-customer 404, ETag conflict, missing precondition, logout. Node HTTP test; browser cookie validation is separate.",
);
