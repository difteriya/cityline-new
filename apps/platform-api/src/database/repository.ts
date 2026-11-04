import { and, asc, eq, exists, gt, inArray, or, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import type { Database } from './connection.js';
import { account, audit, bootstrapState, customerMembership as cm, customers, projectMembership as pm, projects, session, user } from './schema.js';
import { DomainError, notFound, requireVersion, type Actor } from '../domain/model.js';
import type { PlatformRepository, PagePosition, UserRecord } from '../domain/ports.js';
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
const first = <T>(items: T[]): T => items[0] ?? notFound();
function pageFilter(table: typeof customers | typeof projects, after?: PagePosition) {
  return after ? or(gt(table.createdAt, new Date(after.createdAt)), and(eq(table.createdAt, new Date(after.createdAt)), gt(table.id, after.id))) : undefined;
}
function publicUser(value: typeof user.$inferSelect): UserRecord {
  return { id: value.id, name: value.name, email: value.email, active: value.active, role: value.role, version: value.version };
}
export class DrizzlePlatformRepository implements PlatformRepository {
  constructor(readonly db: Database) {}
  async ready() {
    const result = await this.db.execute(sql`SELECT 1 FROM platform_migration WHERE id='0001_foundation'`);
    if (!result.rows.length) throw new Error('Migration not applied');
  }
  private log(tx: Transaction, actorId: string | null, action: string, resourceId: string, metadata: Record<string, unknown> = {}) {
    return tx.insert(audit).values({ id: randomUUID(), actorId, action, resourceId, metadata });
  }
  async getCustomer(id: string) { return (await this.db.select().from(customers).where(eq(customers.id, id)))[0]; }
  async listCustomers(limit: number, after?: PagePosition) {
    return this.db.select().from(customers).where(pageFilter(customers, after)).orderBy(asc(customers.createdAt), asc(customers.id)).limit(limit);
  }
  createCustomer(actor: Actor, data: Parameters<PlatformRepository['createCustomer']>[1]) {
    return this.db.transaction(async tx => {
      const value = first(await tx.insert(customers).values({ ...data, id: randomUUID() }).returning());
      await this.log(tx, actor.id, 'customer.created', value.id); return value;
    });
  }
  updateCustomer(actor: Actor, id: string, data: Parameters<PlatformRepository['updateCustomer']>[2], version: number) {
    return this.db.transaction(async tx => {
      const before = first(await tx.select().from(customers).where(eq(customers.id, id)).for('update'));
      requireVersion(before.version, version);
      const value = first(await tx.update(customers).set({ ...data, version: version + 1 }).where(and(eq(customers.id, id), eq(customers.version, version))).returning());
      if (data.active === false) {
        const users = await tx.select({ userId: cm.userId }).from(cm).where(eq(cm.customerId, id));
        if (users.length) await tx.delete(session).where(inArray(session.userId, users.map(u => u.userId)));
      }
      await this.log(tx, actor.id, 'customer.updated', id, { previousVersion: version, version: value.version, previousActive: before.active, active: value.active, previousStatus: before.cooperationStatus, status: value.cooperationStatus });
      return value;
    });
  }
  private scope(actor: Actor) {
    if (actor.role === 'superadmin') return undefined;
    return and(
      sql`${projects.projectStatus} <> 'archived'`,
      exists(this.db.select({ id: pm.projectId }).from(pm)
        .innerJoin(cm, and(eq(cm.userId, pm.userId), eq(cm.customerId, pm.customerId)))
        .innerJoin(customers, eq(customers.id, cm.customerId))
        .where(and(eq(pm.projectId, projects.id), eq(pm.customerId, projects.customerId), eq(pm.userId, actor.id), eq(pm.active, true), eq(cm.active, true), eq(customers.active, true)))),
    );
  }
  async getProject(actor: Actor, id: string) { return (await this.db.select().from(projects).where(and(eq(projects.id, id), this.scope(actor))))[0]; }
  listProjects(actor: Actor, limit: number, after?: PagePosition) {
    return this.db.select().from(projects).where(and(this.scope(actor), pageFilter(projects, after))).orderBy(asc(projects.createdAt), asc(projects.id)).limit(limit);
  }
  createProject(actor: Actor, data: Parameters<PlatformRepository['createProject']>[1]) {
    return this.db.transaction(async tx => {
      const customer = first(await tx.select().from(customers).where(eq(customers.id, data.customerId)).for('update'));
      if (!customer.active) throw new DomainError(409, 'CUSTOMER_INACTIVE', 'Customer is inactive');
      const value = first(await tx.insert(projects).values({ ...data, id: randomUUID() }).returning());
      await this.log(tx, actor.id, 'project.created', value.id); return value;
    });
  }
  updateProject(actor: Actor, id: string, data: Parameters<PlatformRepository['updateProject']>[2], version: number) {
    return this.db.transaction(async tx => {
      const before = first(await tx.select().from(projects).where(eq(projects.id, id)).for('update'));
      requireVersion(before.version, version);
      const value = first(await tx.update(projects).set({ ...data, version: version + 1 }).where(and(eq(projects.id, id), eq(projects.version, version))).returning());
      await this.log(tx, actor.id, 'project.updated', id, { previousVersion: version, version: value.version, previousStatus: before.projectStatus, status: value.projectStatus }); return value;
    });
  }
  private async validateProjects(tx: Transaction, customerId: string, ids: string[]) {
    if (!ids.length) return;
    const found = await tx.select({ id: projects.id }).from(projects).where(and(eq(projects.customerId, customerId), inArray(projects.id, ids), sql`${projects.projectStatus} <> 'archived'`));
    if (found.length !== ids.length) notFound();
  }
  private async insertIdentity(tx: Transaction, data: { name: string; email: string }, passwordHash: string, role: 'customer' | 'superadmin') {
    const id = randomUUID();
    const identity = first(await tx.insert(user).values({ id, name: data.name, email: data.email.toLowerCase(), role }).returning());
    await tx.insert(account).values({ id: randomUUID(), accountId: id, userId: id, providerId: 'credential', password: passwordHash });
    return identity;
  }
  async createCustomerUser(actor: Actor, customerId: string, data: Parameters<PlatformRepository['createCustomerUser']>[2]) {
    const passwordHash = await hashPassword(data.password);
    return this.db.transaction(async tx => {
      const customer = first(await tx.select().from(customers).where(eq(customers.id, customerId)).for('update'));
      if (!customer.active) throw new DomainError(409, 'CUSTOMER_INACTIVE', 'Customer is inactive');
      await this.validateProjects(tx, customerId, data.projectIds);
      const identity = await this.insertIdentity(tx, data, passwordHash, 'customer');
      await tx.insert(cm).values({ userId: identity.id, customerId });
      if (data.projectIds.length) await tx.insert(pm).values(data.projectIds.map(projectId => ({ projectId, userId: identity.id, customerId })));
      await this.log(tx, actor.id, 'customer.user_created', identity.id, { customerId, projectIds: data.projectIds });
      return publicUser(identity);
    });
  }
  async getMembership(customerId: string, userId: string) { return (await this.db.select().from(cm).where(and(eq(cm.customerId, customerId), eq(cm.userId, userId))))[0]; }
  async setMembership(actor: Actor, customerId: string, userId: string, data: { active: boolean; projectIds: string[] }, version: number) {
    return this.db.transaction(async tx => {
      first(await tx.select().from(customers).where(eq(customers.id, customerId)).for('update'));
      const before = first(await tx.select().from(cm).where(and(eq(cm.customerId, customerId), eq(cm.userId, userId))).for('update'));
      requireVersion(before.version, version);
      await this.validateProjects(tx, customerId, data.projectIds);
      const value = first(await tx.update(cm).set({ active: data.active, version: version + 1 }).where(and(eq(cm.customerId, customerId), eq(cm.userId, userId))).returning());
      await tx.delete(pm).where(and(eq(pm.customerId, customerId), eq(pm.userId, userId)));
      if (data.projectIds.length) await tx.insert(pm).values(data.projectIds.map(projectId => ({ projectId, userId, customerId, active: data.active })));
      await tx.delete(session).where(eq(session.userId, userId));
      await this.log(tx, actor.id, 'membership.updated', userId, { customerId, active: data.active, previousActive: before.active, projectIds: data.projectIds, previousVersion: version, version: value.version });
      return value;
    });
  }
  async getUser(id: string) { const result = (await this.db.select().from(user).where(eq(user.id, id)))[0]; return result && publicUser(result); }
  setUserActive(actor: Actor, id: string, active: boolean, version: number) {
    return this.db.transaction(async tx => {
      const before = first(await tx.select().from(user).where(eq(user.id, id)).for('update'));
      if (before.role === 'superadmin') throw new DomainError(403, 'OWNER_PROTECTED', 'Owner cannot be changed through this endpoint');
      requireVersion(before.version, version);
      const value = first(await tx.update(user).set({ active, version: version + 1, updatedAt: new Date() }).where(eq(user.id, id)).returning());
      await tx.delete(session).where(eq(session.userId, id));
      await this.log(tx, actor.id, 'user.active_changed', id, { previousActive: before.active, active, previousVersion: version, version: value.version });
      return publicUser(value);
    });
  }
  async bootstrap(data: { name: string; email: string; password: string }) {
    const passwordHash = await hashPassword(data.password);
    return this.db.transaction(async tx => {
      const state = first(await tx.select().from(bootstrapState).where(eq(bootstrapState.id, 1)).for('update'));
      const existing = await tx.select({ id: user.id }).from(user).limit(1);
      if (state.initialized || existing.length) throw new DomainError(409, 'ALREADY_INITIALIZED', 'Platform is already initialized');
      const identity = await this.insertIdentity(tx, data, passwordHash, 'superadmin');
      await tx.update(bootstrapState).set({ initialized: true }).where(eq(bootstrapState.id, 1));
      await this.log(tx, identity.id, 'platform.bootstrapped', identity.id);
      return publicUser(identity);
    });
  }
}
