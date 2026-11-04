import { and, asc, eq, gt, or, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import type { Database } from './connection.js';
import * as s from './schema.js';
import { checkMigrations } from './migrate.js';
import { registry, CORE_VERSION } from '../registry.js';
import { DomainError, checkVersion, type Actor, type Admin, type Installation, type NewAdmin, type Settings } from '../domain/model.js';
import type { CmsRepository, PagePosition } from '../domain/ports.js';
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
const first = <T>(rows: T[]): T => { if (!rows[0]) throw new DomainError(404, 'NOT_FOUND', 'Resource not found'); return rows[0]; };
const publicAdmin = (u: typeof s.user.$inferSelect): Admin => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active, version: u.version, createdAt: u.createdAt });
const publicInstallation = (i: typeof s.installation.$inferSelect): Installation => ({ id: i.id, siteName: i.siteName, defaultLocale: i.defaultLocale, enabledLocales: i.enabledLocales, adminLocale: i.adminLocale, centralCatalogRef: i.centralCatalogRef, version: i.version, createdAt: i.createdAt });
export class DrizzleCmsRepository implements CmsRepository {
  constructor(readonly db: Database) {}
  private log(tx: Transaction, actorId: string | null, action: string, resourceId: string) {
    return tx.insert(s.audit).values({ id: randomUUID(), actorId, action, resourceId });
  }
  /** Single row serializes bootstrap and all admin mutations. Lock order is always state then user. */
  private async lock(tx: Transaction) { return first(await tx.select().from(s.bootstrapState).where(eq(s.bootstrapState.id, 1)).for('update')); }
  private async authorized(tx: Transaction, actor: Actor) {
    const u = (await tx.select().from(s.user).where(eq(s.user.id, actor.id)))[0];
    if (!u?.active || u.role !== 'admin') throw new DomainError(401, 'UNAUTHENTICATED', 'Authentication required');
  }
  private async insertAdmin(tx: Transaction, data: Omit<NewAdmin, 'password'>, hash: string) {
    const id = randomUUID();
    const u = first(await tx.insert(s.user).values({ id, name: data.name, email: data.email.toLowerCase().trim(), role: 'admin' }).returning());
    await tx.insert(s.account).values({ id: randomUUID(), accountId: id, userId: id, providerId: 'credential', password: hash });
    return publicAdmin(u);
  }
  async bootstrap(data: NewAdmin & { siteName: string; centralCatalogRef?: string }) {
    const hash = await hashPassword(data.password);
    return this.db.transaction(async tx => {
      const state = await this.lock(tx);
      if (state.initialized || (await tx.select({ id: s.user.id }).from(s.user).limit(1)).length || (await tx.select().from(s.installation).limit(1)).length) throw new DomainError(409, 'ALREADY_INITIALIZED', 'Installation already initialized');
      const localAdmin = await this.insertAdmin(tx, data, hash);
      const value = first(await tx.insert(s.installation).values({ singleton: 1, id: randomUUID(), siteName: data.siteName, centralCatalogRef: data.centralCatalogRef ?? null }).returning());
      for (const m of registry.manifests) {
        await tx.insert(s.moduleInstallation).values({ moduleId: m.moduleId, installedVersion: m.version });
        await tx.insert(s.moduleActivation).values({ moduleId: m.moduleId, active: m.activationMode === 'required_core' });
      }
      await tx.update(s.bootstrapState).set({ initialized: true }).where(eq(s.bootstrapState.id, 1));
      await this.log(tx, localAdmin.id, 'installation.bootstrapped', value.id);
      return { installation: publicInstallation(value), admin: localAdmin };
    });
  }
  async ready() {
    await checkMigrations(this.db);
    const state = (await this.db.select().from(s.bootstrapState).where(eq(s.bootstrapState.id, 1)))[0];
    if (!state?.initialized) throw new Error('Installation is not initialized');
    await this.installation();
    if (!(await this.db.select({ id: s.user.id }).from(s.user).where(and(eq(s.user.active, true), eq(s.user.role, 'admin'))).limit(1)).length) throw new Error('No active local admin');
    const installed = await this.db.select().from(s.moduleInstallation);
    for (const manifest of registry.manifests) if (!installed.some(m => m.moduleId === manifest.moduleId && m.installedVersion === manifest.version)) throw new Error('Module release mismatch');
    return { status: 'ready', coreVersion: CORE_VERSION, capabilities: ['local_auth', 'installation', 'local_admins', 'registry_descriptors'] };
  }
  async installation() { return publicInstallation(first(await this.db.select().from(s.installation).where(eq(s.installation.singleton, 1)))); }
  async updateSettings(actor: Actor, version: number, data: Partial<Settings>) {
    return this.db.transaction(async tx => {
      await this.lock(tx); await this.authorized(tx, actor);
      const before = first(await tx.select().from(s.installation).where(eq(s.installation.singleton, 1)).for('update'));
      checkVersion(before.version, version);
      const value = first(await tx.update(s.installation).set({ ...data, version: version + 1 }).where(eq(s.installation.singleton, 1)).returning());
      await this.log(tx, actor.id, 'installation.settings_updated', value.id); return publicInstallation(value);
    });
  }
  async listAdmins(limit: number, after?: PagePosition) {
    const cursor = after ? or(gt(s.user.createdAt, new Date(after.createdAt)), and(eq(s.user.createdAt, new Date(after.createdAt)), gt(s.user.id, after.id))) : undefined;
    return (await this.db.select().from(s.user).where(cursor).orderBy(asc(s.user.createdAt), asc(s.user.id)).limit(limit)).map(publicAdmin);
  }
  async admin(id: string) { return publicAdmin(first(await this.db.select().from(s.user).where(eq(s.user.id, id)))); }
  async createAdmin(actor: Actor, data: NewAdmin) {
    const hash = await hashPassword(data.password);
    return this.db.transaction(async tx => {
      await this.lock(tx); await this.authorized(tx, actor);
      const value = await this.insertAdmin(tx, data, hash);
      await this.log(tx, actor.id, 'admin.created', value.id); return value;
    });
  }
  async updateAdmin(actor: Actor, id: string, version: number, data: { active?: boolean; name?: string }) {
    return this.db.transaction(async tx => {
      await this.lock(tx); await this.authorized(tx, actor);
      const before = first(await tx.select().from(s.user).where(eq(s.user.id, id)).for('update'));
      checkVersion(before.version, version);
      if (data.active === false && before.active) {
        const others = await tx.select({ id: s.user.id }).from(s.user).where(and(eq(s.user.active, true), sql`${s.user.id} <> ${id}`)).limit(1);
        if (!others.length) throw new DomainError(409, 'LAST_ACTIVE_ADMIN', 'At least one active local admin is required');
      }
      const changedActive = data.active !== undefined && data.active !== before.active;
      const value = first(await tx.update(s.user).set({ ...data, version: version + 1, updatedAt: new Date(), ...(changedActive ? { authEpoch: before.authEpoch + 1 } : {}) }).where(eq(s.user.id, id)).returning());
      if (data.active === false || changedActive) await tx.delete(s.session).where(eq(s.session.userId, id));
      await this.log(tx, actor.id, 'admin.updated', id); return publicAdmin(value);
    });
  }
  async modules() {
    const [installed, grants, activations] = await Promise.all([this.db.select().from(s.moduleInstallation), this.db.select().from(s.moduleGrant), this.db.select().from(s.moduleActivation)]);
    return registry.manifests.map(m => ({ manifest: m, installed: installed.some(i => i.moduleId === m.moduleId && i.installedVersion === m.version), installedVersion: installed.find(i => i.moduleId === m.moduleId)?.installedVersion ?? null,
      granted: grants.some(g => g.moduleId === m.moduleId), grantRequired: m.grantRequired, active: activations.find(a => a.moduleId === m.moduleId)?.active ?? false,
      activationSupported: false, stateMeaning: m.activationMode === 'required_core' ? 'required_core_running' : 'descriptor_only' }));
  }
}
