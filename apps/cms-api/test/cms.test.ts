import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { eq, sql } from 'drizzle-orm';
import { randomBytes, randomUUID } from 'node:crypto';
import { createApplication } from '../dist/app.js';
import { readConfig } from '../dist/config.js';
import { migrate } from '../dist/database/migrate.js';
import { DrizzleCmsRepository } from '../dist/database/repository.js';
import * as schema from '../dist/database/schema.js';
import { Registry } from '../dist/domain/registry.js';
import { coreManifest } from '../dist/registry.js';
import type { Database } from '../dist/database/connection.js';
const origin = 'http://localhost:4200';
const configuration = () => readConfig({ NODE_ENV: 'test', DATABASE_URL: 'postgresql://test:test@localhost/cms_test', AUTH_BASE_URL: origin, ALLOWED_ORIGINS: 'http://localhost:5273', AUTH_SECRET: randomBytes(48).toString('hex') });
const config = configuration();
const credential = () => `Qa-${randomBytes(18).toString('hex')}`;
const initialPassword = credential(), secondPassword = credential();
type System = Awaited<ReturnType<typeof createApplication>>;
let engine: PGlite, engineB: PGlite, db: Database, dbB: Database, system: System, systemB: System;
let ownerId: string, secondId: string, ownerCookie: string, secondCookie: string, localId: string, bId: string;
let sequence = 0;
let fetchSpy: ReturnType<typeof vi.spyOn>;
async function request(method: 'GET'|'POST'|'PATCH', path: string, cookie?: string, payload?: unknown, headers: Record<string,string> = {}, target?: System) {
  return (target ?? system).server.inject({ method, url: `/api/v1${path}`, remoteAddress: `127.0.${Math.floor(++sequence / 240) % 240}.${sequence % 240 + 1}`,
    headers: { origin, ...(cookie ? { cookie } : {}), ...(method !== 'GET' ? { 'content-type': 'application/json' } : {}), ...headers },
    ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }) });
}
async function login(email: string, password: string, target?: System) {
  const r = await request('POST', '/auth/sign-in/email', undefined, { email, password }, {}, target);
  expect(r.statusCode, r.body).toBe(200); expect(r.json()).not.toHaveProperty('token');
  const raw = r.headers['set-cookie'], cookies = (Array.isArray(raw) ? raw : [raw!]);
  expect(cookies.join(';')).toContain('HttpOnly'); expect(cookies.join(';')).toContain('SameSite=Lax'); expect(cookies.join(';')).not.toContain('Domain=');
  const cookie = cookies.map(c => c.split(';')[0]).join('; '); expect(cookie).toContain('cms.session_token='); return cookie;
}
async function version(id: string) { const r = await request('GET', `/admins/${id}`, ownerCookie); expect(r.statusCode).toBe(200); return r.headers.etag as string; }
beforeAll(async () => {
  engine = new PGlite(); db = drizzle(engine, { schema }) as unknown as Database;
  engineB = new PGlite(); dbB = drizzle(engineB, { schema }) as unknown as Database;
  await migrate(db); await migrate(db); await migrate(dbB);
  // Central platform and every remote fetch are unavailable during all application operations.
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network disabled by independence test'));
  system = await createApplication(config, db); systemB = await createApplication(configuration(), dbB);
  const initialized = await system.repository.bootstrap({ name: 'Operator', email: 'admin@example.test', password: initialPassword, siteName: 'Local site' });
  ownerId = initialized.admin.id; localId = initialized.installation.id;
  ownerCookie = await login('admin@example.test', initialPassword);
}, 120000);
afterAll(async () => { fetchSpy?.mockRestore(); await system?.app.close(); await systemB?.app.close(); await engine?.close(); await engineB?.close(); });

describe('A1 standalone CMS: real Nest/Fastify + Better Auth + Drizzle + PostgreSQL engine', () => {
  it('requires independent non-placeholder secret and exact production HTTPS origins without value leaks', () => {
    expect(() => readConfig({})).toThrow('Invalid configuration fields');
    const secret = 'private-invalid-value';
    try { readConfig({ ...config, ALLOWED_ORIGINS: origin, AUTH_SECRET: secret } as never); throw new Error('Expected validation failure'); } catch (e) { expect(String(e)).toContain('AUTH_SECRET'); expect(String(e)).not.toContain(secret); }
    expect(() => readConfig({ ...config, NODE_ENV: 'production', ALLOWED_ORIGINS: origin } as never)).toThrow('HTTPS');
    expect(() => readConfig({ ...config, AUTH_BASE_URL: `${origin}/path`, ALLOWED_ORIGINS: origin } as never)).toThrow('AUTH_BASE_URL');
    expect(() => readConfig({ ...config, CMS_COOKIE_PREFIX: 'platform', ALLOWED_ORIGINS: origin } as never)).toThrow('CMS_COOKIE_PREFIX');
  });
  it('uses checksum-verified idempotent migrations and rejects tampered migration metadata', async () => {
    await migrate(db);
    const previous = (await db.execute<{checksum:string}>(sql`SELECT checksum FROM cms_migration WHERE id='0001_foundation'`)).rows[0]!.checksum;
    await db.execute(sql`UPDATE cms_migration SET checksum='tampered' WHERE id='0001_foundation'`);
    await expect(migrate(db)).rejects.toThrow('checksum mismatch');
    const r = await request('GET','/health/ready'); expect(r.statusCode).toBe(503); expect(r.body).not.toContain(previous);
    await db.execute(sql`UPDATE cms_migration SET checksum=${previous} WHERE id='0001_foundation'`);
  });
  it('reports database/migration/installation readiness separately from liveness', async () => {
    expect((await request('GET','/health/live')).statusCode).toBe(200);
    const ready = await request('GET','/health/ready'); expect(ready.statusCode).toBe(200); expect(ready.json().capabilities).not.toContain('publish');
    const empty = await request('GET','/health/ready',undefined,undefined,{},systemB); expect(empty.statusCode).toBe(503);
    expect(ready.headers['x-request-id']).toMatch(/^[a-f0-9-]{36}$/); expect(ready.headers['cache-control']).toBe('no-store');
  });
  it('refuses repeated bootstrap without changing the installation or local user', async () => {
    await expect(system.repository.bootstrap({ name:'Overwrite',email:'changed@example.test',password:credential(),siteName:'Overwrite' })).rejects.toThrow('already initialized');
    const i = await system.repository.installation(); expect(i.id).toBe(localId); expect(i.siteName).toBe('Local site'); expect((await system.repository.admin(ownerId)).email).toBe('admin@example.test');
  });
  it('atomically permits one bootstrap under a race and preserves one installation/admin', async () => {
    const input = { name:'Local B',email:'admin@example.test',password:initialPassword,siteName:'Separate site' };
    const results = await Promise.allSettled([systemB.repository.bootstrap(input),systemB.repository.bootstrap({ ...input, siteName:'Race overwrite' })]);
    expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1); expect(results.filter(r=>r.status==='rejected')).toHaveLength(1);
    expect(await systemB.repository.listAdmins(10)).toHaveLength(1); bId = (await systemB.repository.installation()).id; expect(bId).not.toBe(localId);
    expect((await request('GET','/health/ready',undefined,undefined,{},systemB)).statusCode).toBe(200);
  });
  it('protects all local metadata and registry endpoints behind current local session', async () => {
    for (const path of ['/me','/installation','/settings','/admins','/content-types','/modules']) { const r = await request('GET',path); expect(r.statusCode).toBe(401); expect(r.json().error.code).toBe('UNAUTHENTICATED'); }
  });
  it('returns identical safe failures for unknown user and wrong password', async () => {
    const unknown = await request('POST','/auth/sign-in/email',undefined,{email:'unknown@example.test',password:credential()});
    const wrong = await request('POST','/auth/sign-in/email',undefined,{email:'admin@example.test',password:credential()});
    expect(unknown.statusCode).toBe(401); expect(wrong.statusCode).toBe(401); expect(unknown.json().error.code).toBe(wrong.json().error.code); expect(wrong.body).not.toMatch(/SELECT|stack|password/i);
  });
  it('blocks signup, profile, account linking and role mutation endpoints', async () => {
    for (const path of ['/auth/sign-up/email','/auth/update-user','/auth/change-password','/auth/link-social','/auth/admin/set-role']) expect((await request('POST',path,ownerCookie,{role:'admin'})).statusCode).toBe(404);
    expect((await request('POST','/auth/sign-in/email',undefined,{email:'admin@example.test',password:initialPassword,role:'superadmin'})).statusCode).toBe(422);
  });
  it('rejects missing/foreign origin, cross-site mutations and non-JSON content types', async () => {
    for (const h of [{origin:''},{origin:'https://evil.example.test'},{'sec-fetch-site':'cross-site'}]) expect((await request('POST','/admins',ownerCookie,{},h)).statusCode).toBe(403);
    expect((await request('POST','/auth/sign-out',ownerCookie,{}, {'content-type':'application/json-unsafe'})).statusCode).toBe(415);
  });
  it('allows explicit UI origin with credentials and rejects foreign CORS origin', async () => {
    const accepted = await request('GET','/me',ownerCookie,undefined,{origin:'http://localhost:5273'}); expect(accepted.headers['access-control-allow-origin']).toBe('http://localhost:5273'); expect(accepted.headers['access-control-allow-credentials']).toBe('true');
    const denied = await request('GET','/me',ownerCookie,undefined,{origin:'https://evil.example.test'}); expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
  it('returns minimal session state without tokens or account data', async () => {
    for (const path of ['/me','/auth/get-session']) { const r = await request('GET',path,ownerCookie); expect(r.statusCode).toBe(200); expect(r.json()).toEqual({user:{id:ownerId,role:'admin'}}); expect(r.body).not.toContain(initialPassword); }
  });
  it('stores only Better Auth password hashes and fixed local admin role', async () => {
    const r = await request('POST','/admins',ownerCookie,{name:'Second admin',email:'SECOND@example.test',password:secondPassword});
    expect(r.statusCode,r.body).toBe(201); expect(r.json().email).toBe('second@example.test'); expect(r.json().role).toBe('admin'); expect(r.body).not.toMatch(/password|authEpoch|accountId/); secondId = r.json().id;
    const account = (await db.select().from(schema.account).where(eq(schema.account.userId,secondId)))[0]!; expect(account.password).not.toBe(secondPassword); expect(account.password).toMatch(/^[a-f0-9]+:[a-f0-9]+$/);
    secondCookie = await login('second@example.test',secondPassword);
    expect((await request('POST','/admins',ownerCookie,{name:'Duplicate',email:'second@example.test',password:credential()})).statusCode).toBe(409);
    expect((await request('POST','/admins',ownerCookie,{name:'Escalate',email:'third@example.test',password:credential(),role:'superadmin'})).statusCode).toBe(422);
  });
  it('paginates admins with actor-bound signed cursor, maximum size and no credential fields', async () => {
    const first = await request('GET','/admins?limit=1',ownerCookie); expect(first.statusCode).toBe(200); expect(first.json().items).toHaveLength(1); expect(first.json().page.hasMore).toBe(true);
    const cursor = first.json().page.nextCursor;
    const next = await request('GET',`/admins?limit=1&cursor=${encodeURIComponent(cursor)}`,ownerCookie); expect(next.statusCode).toBe(200); expect(next.json().items[0].id).not.toBe(first.json().items[0].id);
    expect((await request('GET',`/admins?cursor=${encodeURIComponent(cursor)}`,secondCookie)).statusCode).toBe(422);
    expect((await request('GET','/admins?limit=101',ownerCookie)).statusCode).toBe(422); expect((await request('GET','/admins?cursor=forged',ownerCookie)).statusCode).toBe(422);
  });
  it('updates local settings with ETag and rejects immutable/unknown fields and stale versions', async () => {
    const before = await request('GET','/installation',ownerCookie); expect(before.json().defaultLocale).toBe('az'); expect(before.json().enabledLocales).toEqual(['az','ru','en']); expect(before.json().adminLocale).toBe('az');
    expect((await request('PATCH','/settings',ownerCookie,{siteName:'Updated'})).statusCode).toBe(428);
    const v = before.headers.etag as string;
    expect((await request('PATCH','/settings',ownerCookie,{id:randomUUID()},{'if-match':v})).statusCode).toBe(422);
    expect((await request('PATCH','/settings',ownerCookie,{coreVersion:'9.0.0'},{'if-match':v})).statusCode).toBe(422);
    expect((await request('PATCH','/settings',ownerCookie,{enabledLocales:['ru']},{'if-match':v})).statusCode).toBe(422);
    const changed = await request('PATCH','/settings',ownerCookie,{siteName:'Updated local site'},{'if-match':v}); expect(changed.statusCode).toBe(200); expect(changed.json().id).toBe(localId); expect(changed.json().coreVersion).toBe('0.1.0');
    expect((await request('PATCH','/settings',ownerCookie,{siteName:'Stale'},{'if-match':v})).statusCode).toBe(412);
  });
  it('rejects invalid resource identifiers and exposes safe error request IDs', async () => {
    const invalid = await request('GET','/admins/not-an-id',ownerCookie); expect(invalid.statusCode).toBe(422); expect(invalid.json().error.requestId).toBe(invalid.headers['x-request-id']);
    expect((await request('GET',`/admins/${randomUUID()}`,ownerCookie)).statusCode).toBe(404); expect(invalid.body).not.toMatch(/stack|SELECT/);
  });
  it('revokes every disabled admin session and re-enable does not revive old cookies', async () => {
    const prior = secondCookie;
    const changed = await request('PATCH',`/admins/${secondId}`,ownerCookie,{active:false},{'if-match':await version(secondId)}); expect(changed.statusCode).toBe(200);
    expect(await db.select().from(schema.session).where(eq(schema.session.userId,secondId))).toHaveLength(0);
    expect((await request('GET','/me',prior)).statusCode).toBe(401);
    const denied = await request('POST','/auth/sign-in/email',undefined,{email:'second@example.test',password:secondPassword}); expect(denied.statusCode).toBe(401); expect(denied.json().error.code).toBe('INVALID_CREDENTIALS');
    expect((await request('PATCH',`/admins/${secondId}`,ownerCookie,{active:true},{'if-match':await version(secondId)})).statusCode).toBe(200);
    expect((await request('GET','/me',prior)).statusCode).toBe(401); secondCookie = await login('second@example.test',secondPassword);
  });
  it('rejects a persisted stale auth epoch even after user becomes active again', async () => {
    await db.update(schema.session).set({authEpoch:0}).where(eq(schema.session.userId,secondId));
    expect((await request('GET','/me',secondCookie)).statusCode).toBe(401); secondCookie = await login('second@example.test',secondPassword);
  });
  it('checks persisted active state even if session deletion was bypassed outside the app', async () => {
    await db.update(schema.user).set({active:false}).where(eq(schema.user.id,secondId)); expect((await request('GET','/me',secondCookie)).statusCode).toBe(401);
    await db.update(schema.user).set({active:true}).where(eq(schema.user.id,secondId));
  });
  it('rejects expired sessions and forged signed cookies', async () => {
    await db.update(schema.session).set({expiresAt:new Date(Date.now()-10000)}).where(eq(schema.session.userId,secondId)); expect((await request('GET','/me',secondCookie)).statusCode).toBe(401);
    expect((await request('GET','/me',`cms.session_token=${randomBytes(32).toString('hex')}.forged`)).statusCode).toBe(401); secondCookie = await login('second@example.test',secondPassword);
  });
  it('keeps two actual CMS databases and auth secrets independent, even with the same local email', async () => {
    const bCookie = await login('admin@example.test',initialPassword,systemB);
    expect((await request('GET','/me',ownerCookie,undefined,{},systemB)).statusCode).toBe(401);
    expect((await request('GET','/me',bCookie)).statusCode).toBe(401);
    const b = await request('GET','/installation',bCookie,undefined,{},systemB); expect(b.json().id).toBe(bId); expect(b.json().siteName).not.toBe('Updated local site');
    expect((await request('PATCH','/settings',ownerCookie,{siteName:'Cross-instance'},{'x-installation-id':localId,'if-match':'"1"'},systemB)).statusCode).toBe(409);
    expect((await request('GET','/me',ownerCookie,undefined,{'x-installation-id':bId},systemB)).statusCode).toBe(401);
    expect((await request('POST','/admins',ownerCookie,{name:'Wrong scope',email:'scope@example.test',password:credential(),installationId:bId})).statusCode).toBe(422);
  });
  it('returns descriptor-only type metadata and distinct installed/granted/active core states', async () => {
    const types = await request('GET','/content-types',ownerCookie); expect(types.statusCode).toBe(200); expect(types.json().entriesAvailable).toBe(false); expect(types.json().items[0].runtime).toBe('descriptor_only'); expect(types.json().items[0].fields[0].localized).toBe(true);
    const modules = await request('GET','/modules',ownerCookie); expect(modules.statusCode).toBe(200); expect(modules.json().items[0]).toMatchObject({installed:true,granted:false,grantRequired:false,active:true,activationSupported:false,stateMeaning:'required_core_running'});
    expect((await request('POST','/modules/cms.core/activation',ownerCookie,{active:true})).statusCode).toBe(404);
    for (const path of ['/entries','/media','/leads','/integrations/platform/pair']) expect((await request('POST',path,ownerCookie,{})).statusCode).toBe(404);
  });
  it('validates registry duplicates, type collisions, field metadata, dependency versions and cycles', () => {
    const make = () => structuredClone(coreManifest);
    expect(()=>new Registry([make(),make()],'0.1.0','0.1.0')).toThrow('duplicate module');
    const collision = {...make(),moduleId:'other.plugin',activationMode:'optional' as const}; expect(()=>new Registry([make(),collision],'0.1.0','0.1.0')).toThrow('duplicate content');
    const invalid = {...make(),version:'latest'}; expect(()=>new Registry([invalid],'0.1.0','0.1.0')).toThrow('version');
    expect(()=>new Registry([make()],'1.0.0','0.1.0')).toThrow('Incompatible');
    const a = {...make(),moduleId:'sample.alpha',activationMode:'optional' as const,contentTypes:[],dependencies:{'sample.beta':{min:'0.1.0',maxExclusive:'0.2.0'}}};
    const b = {...a,moduleId:'sample.beta',dependencies:{'sample.alpha':{min:'0.1.0',maxExclusive:'0.2.0'}}};
    expect(()=>new Registry([a,b],'0.1.0','0.1.0')).toThrow('cycle'); expect(()=>new Registry([a],'0.1.0','0.1.0')).toThrow('Unavailable');
    const badVersion = {...b,version:'0.2.0',dependencies:{}}; expect(()=>new Registry([a,badVersion],'0.1.0','0.1.0')).toThrow('Unavailable');
    const duplicateFields = make(); duplicateFields.contentTypes[0]!.fields.push(duplicateFields.contentTypes[0]!.fields[0]!); expect(()=>new Registry([duplicateFields],'0.1.0','0.1.0')).toThrow('field');
    const registry = new Registry([make()],'0.1.0','0.1.0'); expect(Object.isFrozen(registry.manifests[0])).toBe(true);
  });
  it('enforces a safe JSON body size limit and safe malformed JSON failures', async () => {
    const huge = await request('POST','/admins',ownerCookie,{name:'x'.repeat(70000)}); expect(huge.statusCode).toBe(413); expect(huge.json().error.requestId).toBe(huge.headers['x-request-id']);
    const malformed = await system.server.inject({method:'POST',url:'/api/v1/admins',remoteAddress:'127.1.8.9',headers:{origin,'content-type':'application/json',cookie:ownerCookie},payload:'{"invalid"'}); expect(malformed.statusCode).toBe(400); expect(malformed.json().error).toBeDefined();
  });
  it('prevents spoofed forwarding/peer headers bypassing the auth rate bucket', async () => {
    const statuses = [];
    for (let i=0;i<23;i++) { const r = await system.server.inject({method:'POST',url:'/api/v1/auth/sign-in/email',remoteAddress:'192.0.2.5',headers:{origin,'content-type':'application/json','x-cms-remote-ip':`198.51.100.${i}`,'x-forwarded-for':`203.0.113.${i}`},payload:JSON.stringify({email:'none@example.test',password:credential()})}); statuses.push(r.statusCode); }
    expect(statuses.slice(20)).toEqual([429,429,429]);
  }, 60000);
  it('serializes concurrent self-disable operations so at least one recovery admin remains', async () => {
    const ownerVersion = await version(ownerId), secondVersion = await version(secondId);
    const results = await Promise.all([request('PATCH',`/admins/${ownerId}`,ownerCookie,{active:false},{'if-match':ownerVersion}),request('PATCH',`/admins/${secondId}`,secondCookie,{active:false},{'if-match':secondVersion})]);
    expect(results.map(r=>r.statusCode).sort()).toEqual([200,409]);
    const admins = await system.repository.listAdmins(10); expect(admins.filter(a=>a.active)).toHaveLength(1);
    const remaining = admins.find(a=>a.active)!, disabled = admins.find(a=>!a.active)!;
    const cookie = remaining.id===ownerId ? ownerCookie : secondCookie;
    const forbidden = await request('PATCH',`/admins/${remaining.id}`,cookie,{active:false},{'if-match':`"${remaining.version}"`}); expect(forbidden.statusCode).toBe(409); expect(forbidden.json().error.code).toBe('LAST_ACTIVE_ADMIN');
    expect((await request('PATCH',`/admins/${disabled.id}`,cookie,{active:true},{'if-match':`"${disabled.version}"`})).statusCode).toBe(200);
    ownerCookie = await login('admin@example.test',initialPassword); secondCookie = await login('second@example.test',secondPassword);
  });
  it('logs out by deleting the local session and refuses its old cookie', async () => {
    const before = secondCookie; const r = await request('POST','/auth/sign-out',before,{}); expect(r.statusCode).toBe(200); expect(r.json()).toEqual({success:true}); expect((await request('GET','/me',before)).statusCode).toBe(401);
  });
  it('fails readiness safely when the local database schema is unavailable', async () => {
    await dbB.execute(sql`DROP TABLE cms_migration`);
    const r = await request('GET','/health/ready',undefined,undefined,{},systemB);
    expect(r.statusCode).toBe(503); expect(r.json().error.code).toBe('NOT_READY'); expect(r.body).not.toMatch(/SELECT|relation|cms_migration|stack/);
    expect((await request('GET','/health/live',undefined,undefined,{},systemB)).statusCode).toBe(200);
  });
  it('completed bootstrap/login/settings/admin/registry with all remote fetch disabled and emits no secret audit payload', async () => {
    expect(fetchSpy).not.toHaveBeenCalled();
    const audits = await db.select().from(schema.audit); expect(audits.some(a=>a.action==='installation.bootstrapped')).toBe(true); expect(audits.some(a=>a.action==='admin.updated')).toBe(true);
    const serialized = JSON.stringify(audits); expect(serialized).not.toContain(initialPassword); expect(serialized).not.toContain(secondPassword); expect(serialized).not.toContain(config.AUTH_SECRET); expect(serialized).not.toMatch(/session_token|password|SELECT/);
  });
});
