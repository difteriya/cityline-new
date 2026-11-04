import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { eq, sql } from 'drizzle-orm';
import { randomBytes, randomUUID } from 'node:crypto';
import { createApplication } from '../dist/app.js';
import { readConfig } from '../dist/config.js';
import { migrate } from '../dist/database/migrate.js';
import { DrizzlePlatformRepository } from '../dist/database/repository.js';
import * as schema from '../dist/database/schema.js';
import type { Database } from '../dist/database/connection.js';

const origin = 'http://localhost:4100';
const config = readConfig({ NODE_ENV: 'test', DATABASE_URL: 'postgresql://test:test@localhost/test', AUTH_BASE_URL: origin, ALLOWED_ORIGINS: 'http://localhost:5173', AUTH_SECRET: randomBytes(48).toString('hex') });
const credential = () => `Qa-${randomBytes(16).toString('hex')}`;
const ownerPassword = credential(); const customerPassword = credential(); const qaPassword = credential();
let engine: PGlite;
let db: Database;
let system: Awaited<ReturnType<typeof createApplication>>;
let ownerCookie: string; let faridaCookie: string; let qaCookie: string;
let customerId: string; let qaCustomerId: string; let faridaUserId: string; let qaUserId: string;
let projectIds: string[] = []; let qaProjectId: string;
let requestSequence = 0;
async function request(method: 'GET' | 'POST' | 'PATCH', url: string, cookie?: string, payload?: unknown, extra: Record<string, string> = {}) {
  return system.server.inject({ method, url: `/api/v1${url}`, remoteAddress: `127.0.0.${++requestSequence % 250 + 1}`, headers: { origin, ...(cookie ? { cookie } : {}), ...(method !== 'GET' ? { 'content-type': 'application/json' } : {}), ...extra }, ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }) });
}
async function login(email: string, password: string) {
  const response = await request('POST', '/auth/sign-in/email', undefined, { email, password });
  expect(response.statusCode, response.body).toBe(200);
  expect(response.json()).not.toHaveProperty('token');
  const raw = response.headers['set-cookie'];
  const cookies = (Array.isArray(raw) ? raw : [raw!]).map(c => c.split(';')[0]).join('; ');
  expect(cookies).toContain('platform.session_token=');
  return cookies;
}
beforeAll(async () => {
  engine = new PGlite(); db = drizzle(engine, { schema }) as unknown as Database;
  await migrate(db); await migrate(db);
  system = await createApplication(config, db);
  await system.repository.bootstrap({ name: 'Owner', email: 'owner@example.test', password: ownerPassword });
  ownerCookie = await login('owner@example.test', ownerPassword);
}, 120000);
afterAll(async () => { await system?.app.close(); await engine?.close(); });

describe('Real HTTP + Drizzle + PGlite integration (not production PostgreSQL)', () => {
  it('validates configuration without exposing values', () => {
    expect(() => readConfig({})).toThrow('Invalid configuration fields');
    expect(() => readConfig({ ...process.env, DATABASE_URL: config.DATABASE_URL, AUTH_BASE_URL: origin, ALLOWED_ORIGINS: origin, AUTH_SECRET: 'short-private-value' })).toThrow('AUTH_SECRET');
    expect(() => readConfig({ ...config, NODE_ENV: 'production', ALLOWED_ORIGINS: origin } as never)).toThrow('HTTPS');
  });
  it('provides liveness/readiness and generated request IDs', async () => {
    for (const path of ['/health/live', '/health/ready']) {
      const response = await request('GET', path);
      expect(response.statusCode).toBe(200); expect(response.headers['x-request-id']).toMatch(/^[a-f0-9-]{36}$/);
      expect(response.headers['cache-control']).toBe('no-store');
    }
  });
  it('requires authentication and returns a safe error envelope', async () => {
    const response = await request('GET', '/projects');
    expect(response.statusCode).toBe(401); expect(response.json().error.code).toBe('UNAUTHENTICATED');
    expect(response.json().error.requestId).toBe(response.headers['x-request-id']);
    expect(response.body).not.toMatch(/stack|SELECT|password/i);
  });
  it('blocks public registration and role mutation routes', async () => {
    for (const path of ['/auth/sign-up/email', '/auth/update-user']) {
      const response = await request('POST', path, ownerCookie, { role: 'superadmin' }); expect(response.statusCode).toBe(404);
    }
  });
  it('rejects missing/foreign origin and cross-site writes', async () => {
    for (const headers of [{ origin: 'https://evil.example.test' }, { origin: '' }, { 'sec-fetch-site': 'cross-site' }]) {
      const response = await request('POST', '/customers', ownerCookie, { displayName: 'Blocked' }, headers);
      expect(response.statusCode).toBe(403);
    }
  });
  it('rejects invalid credentials and unknown user without leaking identities', async () => {
    const a = await request('POST', '/auth/sign-in/email', undefined, { email: 'nobody@example.test', password: credential() });
    const b = await request('POST', '/auth/sign-in/email', undefined, { email: 'owner@example.test', password: credential() });
    expect(a.statusCode).toBe(401); expect(b.statusCode).toBe(401);
    expect(a.json().error.code).toBe(b.json().error.code);
  });
  it('creates Farida and an independent QA customer', async () => {
    const response = await request('POST', '/customers', ownerCookie, { displayName: 'Fəridə', contacts: { email: 'farida@example.test' } });
    expect(response.statusCode, response.body).toBe(201); customerId = response.json().id;
    expect(response.headers.etag).toBe('"1"');
    const qa = await request('POST', '/customers', ownerCookie, { displayName: 'QA customer' });
    expect(qa.statusCode).toBe(201); qaCustomerId = qa.json().id;
  });
  it('creates Cityline/GSP/IOTECH/GPS plus and separate QA project', async () => {
    for (const [name, slug] of [['Cityline', 'cityline'], ['GSP', 'gsp'], ['IOTECH', 'iotech'], ['GPS plus', 'gps-plus']]) {
      const response = await request('POST', '/projects', ownerCookie, { customerId, name, publicUrl: `https://${slug}.example.test`, cmsUrl: `https://cms.${slug}.example.test` });
      expect(response.statusCode, response.body).toBe(201); projectIds.push(response.json().id);
    }
    const response = await request('POST', '/projects', ownerCookie, { customerId: qaCustomerId, name: 'QA', publicUrl: 'https://qa.example.test', cmsUrl: 'https://cms.qa.example.test' });
    expect(response.statusCode).toBe(201); qaProjectId = response.json().id;
  });
  it('creates customer identities with explicit project assignments', async () => {
    const response = await request('POST', `/customers/${customerId}/users`, ownerCookie, { name: 'Fəridə', email: 'Farida@example.test', password: customerPassword, projectIds });
    expect(response.statusCode, response.body).toBe(201); faridaUserId = response.json().id;
    expect(response.json().role).toBe('customer'); expect(response.body).not.toContain(customerPassword);
    const qa = await request('POST', `/customers/${qaCustomerId}/users`, ownerCookie, { name: 'QA', email: 'qa@example.test', password: qaPassword, projectIds: [qaProjectId] });
    expect(qa.statusCode).toBe(201); qaUserId = qa.json().id;
    faridaCookie = await login('farida@example.test', customerPassword); qaCookie = await login('qa@example.test', qaPassword);
  });
  it('serves only four customer projects with strict allowlist', async () => {
    const response = await request('GET', '/customer/projects', faridaCookie);
    expect(response.statusCode).toBe(200); const items = response.json().items;
    expect(items.map((v: { name: string }) => v.name).sort()).toEqual(['Cityline', 'GSP', 'GPS plus', 'IOTECH'].sort());
    for (const item of items) {
      expect(Object.keys(item).sort()).toEqual(['id', 'name', 'publicUrl', 'cmsUrl', 'connectionSummary'].sort());
      expect(item.connectionSummary).toEqual({ status: 'not_configured', launchAvailable: false });
    }
    expect(response.body).not.toMatch(/contacts|cooperationStatus|installationId|customerId|amount|contract|password|support/i);
  });
  it('returns safe 404 for cross-tenant and unknown project IDs', async () => {
    for (const target of [qaProjectId, randomUUID()]) {
      const response = await request('GET', `/customer/projects/${target}`, faridaCookie);
      expect(response.statusCode).toBe(404); expect(response.json().error.code).toBe('NOT_FOUND');
    }
    expect((await request('GET', `/customer/projects/${projectIds[0]}`, qaCookie)).statusCode).toBe(404);
  });
  it('customer cannot call any superadmin CRUD or membership endpoint', async () => {
    for (const [method, path, body] of [
      ['GET', '/customers', undefined], ['GET', '/projects', undefined],
      ['POST', '/customers', { displayName: 'Escalated' }], ['PATCH', `/projects/${projectIds[0]}`, { name: 'Escalated' }],
      ['POST', `/customers/${customerId}/users`, {}], ['PATCH', `/users/${faridaUserId}`, { active: true }],
      ['PATCH', `/customers/${customerId}/memberships/${faridaUserId}`, { active: true, projectIds: [qaProjectId] }],
    ] as const) expect((await request(method, path, faridaCookie, body)).statusCode).toBe(403);
  });
  it('rejects mass assignment, role escalation, invalid references and unsafe URLs', async () => {
    expect((await request('POST', '/customers', ownerCookie, { displayName: 'Bad', role: 'superadmin' })).statusCode).toBe(422);
    expect((await request('POST', `/customers/${customerId}/users`, ownerCookie, { name: 'Bad', email: 'bad@example.test', password: credential(), projectIds, role: 'superadmin' })).statusCode).toBe(422);
    expect((await request('POST', `/customers/${customerId}/users`, ownerCookie, { name: 'Bad', email: 'bad@example.test', password: credential(), projectIds: [qaProjectId] })).statusCode).toBe(404);
    expect((await request('PATCH', `/projects/${projectIds[0]}`, ownerCookie, { customerId: qaCustomerId }, { 'if-match': '"1"' })).statusCode).toBe(422);
    expect((await request('POST', '/projects', ownerCookie, { customerId, name: 'Bad', publicUrl: 'javascript:alert(1)', cmsUrl: 'https://cms.bad.example.test' })).statusCode).toBe(422);
  });
  it('handles duplicate URLs and invalid body without internal details', async () => {
    const response = await request('POST', '/projects', ownerCookie, { customerId, name: 'Duplicate', publicUrl: 'https://cityline.example.test', cmsUrl: 'https://cms.other.example.test' });
    expect(response.statusCode).toBe(409); expect(response.body).not.toMatch(/INSERT|constraint|Drizzle|stack/);
    expect((await request('POST', '/customers', ownerCookie, { displayName: '' })).statusCode).toBe(422);
    expect((await request('POST', '/projects', ownerCookie, { customerId, name: 'Invalid URL', publicUrl: 'not-a-url', cmsUrl: 'https://cms.invalid.example.test' })).statusCode).toBe(422);
  });
  it('enforces ETags and increments versions atomically', async () => {
    const path = `/projects/${projectIds[0]}`;
    expect((await request('GET', path, ownerCookie)).headers.etag).toBe('"1"');
    expect((await request('PATCH', path, ownerCookie, { name: 'Cityline' })).statusCode).toBe(428);
    expect((await request('PATCH', path, ownerCookie, { name: 'Cityline' }, { 'if-match': '"9"' })).statusCode).toBe(412);
    const response = await request('PATCH', path, ownerCookie, { name: 'Cityline', projectStatus: 'live' }, { 'if-match': '"1"' });
    expect(response.statusCode).toBe(200); expect(response.headers.etag).toBe('"2"');
    expect((await request('PATCH', path, ownerCookie, { name: 'Overwritten' }, { 'if-match': '"1"' })).statusCode).toBe(412);
  });
  it('uses signed scope-bound pagination and validates query inputs', async () => {
    const first = await request('GET', '/customer/projects?limit=2', faridaCookie);
    expect(first.json().items).toHaveLength(2); expect(first.json().page.hasMore).toBe(true);
    const cursor = first.json().page.nextCursor;
    const second = await request('GET', `/customer/projects?limit=2&cursor=${cursor}`, faridaCookie);
    expect(second.json().items).toHaveLength(2); expect(second.json().page.hasMore).toBe(false);
    expect(new Set([...first.json().items, ...second.json().items].map(v => v.id)).size).toBe(4);
    expect((await request('GET', `/customer/projects?cursor=${cursor}`, qaCookie)).statusCode).toBe(422);
    expect((await request('GET', '/customer/projects?limit=101', faridaCookie)).statusCode).toBe(422);
    expect((await request('GET', '/customer/projects?cursor=malformed', faridaCookie)).statusCode).toBe(422);
  });
  it('rejects logged-out, forged and expired sessions', async () => {
    const temporary = await login('qa@example.test', qaPassword);
    expect((await request('POST', '/auth/sign-out', temporary, {})).statusCode).toBe(200);
    expect((await request('GET', '/me', temporary)).statusCode).toBe(401);
    expect((await request('GET', '/me', 'platform.session_token=forged')).statusCode).toBe(401);
    await db.update(schema.session).set({ expiresAt: new Date(0) }).where(eq(schema.session.userId, qaUserId));
    expect((await request('GET', '/me', qaCookie)).statusCode).toBe(401);
    qaCookie = await login('qa@example.test', qaPassword);
  });
  it('revokes sessions on user disable and refuses login until enabled', async () => {
    const path = `/users/${qaUserId}`;
    expect((await request('PATCH', path, ownerCookie, { active: false }, { 'if-match': '"1"' })).statusCode).toBe(200);
    expect((await request('GET', '/me', qaCookie)).statusCode).toBe(401);
    expect((await request('POST', '/auth/sign-in/email', undefined, { email: 'qa@example.test', password: qaPassword })).statusCode).toBe(401);
    expect((await request('PATCH', path, ownerCookie, { active: true }, { 'if-match': '"2"' })).statusCode).toBe(200);
    qaCookie = await login('qa@example.test', qaPassword);
  });
  it('protects sole superadmin from disabling and repeated bootstrap', async () => {
    const owner = (await request('GET', '/me', ownerCookie)).json();
    expect((await request('PATCH', `/users/${owner.id}`, ownerCookie, { active: false }, { 'if-match': '"1"' })).statusCode).toBe(403);
    await expect(system.repository.bootstrap({ name: 'Second owner', email: 'second@example.test', password: credential() })).rejects.toMatchObject({ code: 'ALREADY_INITIALIZED' });
    expect((await db.select().from(schema.user).where(eq(schema.user.role, 'superadmin')))).toHaveLength(1);
  });
  it('changes membership assignments, revokes session, prevents cross-customer assignment', async () => {
    const path = `/customers/${customerId}/memberships/${faridaUserId}`;
    expect((await request('GET', path, ownerCookie)).headers.etag).toBe('"1"');
    expect((await request('PATCH', path, ownerCookie, { active: true, projectIds: [qaProjectId] }, { 'if-match': '"1"' })).statusCode).toBe(404);
    expect((await request('PATCH', path, ownerCookie, { active: true, projectIds: projectIds.slice(0, 1) }, { 'if-match': '"1"' })).statusCode).toBe(200);
    expect((await request('GET', '/me', faridaCookie)).statusCode).toBe(401);
    faridaCookie = await login('farida@example.test', customerPassword);
    expect((await request('GET', '/customer/projects', faridaCookie)).json().items).toHaveLength(1);
    expect((await request('GET', `/customer/projects/${projectIds[1]}`, faridaCookie)).statusCode).toBe(404);
    await request('PATCH', path, ownerCookie, { active: false, projectIds }, { 'if-match': '"2"' });
    faridaCookie = await login('farida@example.test', customerPassword);
    expect((await request('GET', '/customer/projects', faridaCookie)).json().items).toHaveLength(0);
    await request('PATCH', path, ownerCookie, { active: true, projectIds }, { 'if-match': '"3"' });
    faridaCookie = await login('farida@example.test', customerPassword);
  });
  it('archives projects locally; ended cooperation does not disable projects', async () => {
    expect((await request('PATCH', `/customers/${customerId}`, ownerCookie, { cooperationStatus: 'ended' }, { 'if-match': '"1"' })).statusCode).toBe(200);
    expect((await request('GET', '/customer/projects', faridaCookie)).json().items).toHaveLength(4);
    expect((await request('PATCH', `/projects/${projectIds[1]}`, ownerCookie, { projectStatus: 'archived' }, { 'if-match': '"1"' })).statusCode).toBe(200);
    expect((await request('GET', '/customer/projects', faridaCookie)).json().items).toHaveLength(3);
    expect((await request('GET', `/projects/${projectIds[1]}`, ownerCookie)).json().projectStatus).toBe('archived');
    expect((await request('POST', `/projects/${projectIds[0]}/launch/start`, ownerCookie, {})).statusCode).toBe(404);
  });
  it('deactivates customer access without deleting data', async () => {
    expect((await request('PATCH', `/customers/${qaCustomerId}`, ownerCookie, { active: false }, { 'if-match': '"1"' })).statusCode).toBe(200);
    expect((await request('GET', '/me', qaCookie)).statusCode).toBe(401);
    qaCookie = await login('qa@example.test', qaPassword);
    expect((await request('GET', '/customer/projects', qaCookie)).json().items).toHaveLength(0);
    expect((await request('GET', `/projects/${qaProjectId}`, ownerCookie)).statusCode).toBe(200);
  });
  it('rejects oversized input and malformed JSON; enforces auth rate limits', async () => {
    const huge = await request('POST', '/customers', ownerCookie, { displayName: 'x'.repeat(70000) }); expect(huge.statusCode).toBe(413);
    const malformed = await system.server.inject({ method: 'POST', url: '/api/v1/customers', headers: { origin, cookie: ownerCookie, 'content-type': 'application/json' }, payload: '{' });
    expect(malformed.statusCode).toBe(400); expect(malformed.body).not.toMatch(/stack|SyntaxError/);
    let finalStatus = 0;
    for (let i = 0; i < 22; i++) {
      const response = await system.server.inject({ method: 'POST', url: '/api/v1/auth/sign-in/email', remoteAddress: '192.0.2.2', headers: { origin, 'content-type': 'application/json', 'x-platform-remote-ip': `198.51.100.${i + 1}`, 'x-forwarded-for': `203.0.113.${i + 1}` }, payload: JSON.stringify({ email: 'rate@example.test', password: credential() }) }); finalStatus = response.statusCode;
    }
    expect(finalStatus).toBe(429);
  });
  it('stores hashed credentials and secretless, transactional audit metadata', async () => {
    const accounts = await db.select().from(schema.account);
    expect(accounts.every(a => a.password && ![ownerPassword, customerPassword, qaPassword].includes(a.password))).toBe(true);
    const records = await db.select().from(schema.audit);
    expect(records.some(a => a.action === 'platform.bootstrapped')).toBe(true);
    expect(records.some(a => a.action === 'membership.updated')).toBe(true);
    const text = JSON.stringify(records);
    expect(text).not.toContain(ownerPassword); expect(text).not.toContain(customerPassword); expect(text).not.toMatch(/session_token|password|cookie/i);
  });
  it('serializes competing edits without silently losing an update', async () => {
    const created = await request('POST', '/customers', ownerCookie, { displayName: 'Concurrency fixture' });
    const id = created.json().id;
    const results = await Promise.all([
      request('PATCH', `/customers/${id}`, ownerCookie, { displayName: 'Edit A' }, { 'if-match': '"1"' }),
      request('PATCH', `/customers/${id}`, ownerCookie, { displayName: 'Edit B' }, { 'if-match': '"1"' }),
    ]);
    expect(results.map(r => r.statusCode).sort()).toEqual([200, 412]);
  });
  it('enforces cross-customer relationships at database level too', async () => {
    await expect(db.insert(schema.projectMembership).values({ userId: faridaUserId, customerId, projectId: qaProjectId })).rejects.toThrow();
    const rows = await db.select().from(schema.projectMembership).where(eq(schema.projectMembership.projectId, qaProjectId));
    expect(rows.every(row => row.customerId === qaCustomerId)).toBe(true);
  });
  it('reports dependency unavailability without stack or SQL leakage', async () => {
    await db.execute(sql`ALTER TABLE platform_migration RENAME TO hidden_migration`);
    try {
      const response = await request('GET', '/health/ready'); expect(response.statusCode).toBe(503);
      expect(response.json().error.code).toBe('DEPENDENCY_UNAVAILABLE');
      expect(response.body).not.toMatch(/SELECT|stack|postgres|Drizzle/);
    } finally { await db.execute(sql`ALTER TABLE hidden_migration RENAME TO platform_migration`); }
  });
  it('serializes two simultaneous bootstrap attempts on an empty database', async () => {
    const secondEngine = new PGlite(); const secondDb = drizzle(secondEngine, { schema }) as unknown as Database;
    try {
      await migrate(secondDb); const repository = new DrizzlePlatformRepository(secondDb);
      const results = await Promise.allSettled([
        repository.bootstrap({ name: 'A', email: 'a@example.test', password: credential() }),
        repository.bootstrap({ name: 'B', email: 'b@example.test', password: credential() }),
      ]);
      expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
      expect(results.filter(r => r.status === 'rejected')).toHaveLength(1);
      expect(await secondDb.select().from(schema.user)).toHaveLength(1);
    } finally { await secondEngine.close(); }
  }, 30000);
});

