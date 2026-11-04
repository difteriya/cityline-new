import { DomainError, notFound, requireOwner, type Actor } from '../domain/model.js';
import type { PlatformRepository, ProjectRecord, PagePosition } from '../domain/ports.js';

// Use cases depend on a port, never on HTTP, Nest or an ORM.
export class PlatformService {
  constructor(private readonly repository: PlatformRepository) {}
  customers(actor: Actor, limit: number, after?: PagePosition) { requireOwner(actor); return this.repository.listCustomers(limit, after); }
  async customer(actor: Actor, id: string) { requireOwner(actor); return await this.repository.getCustomer(id) ?? notFound(); }
  createCustomer(actor: Actor, data: Parameters<PlatformRepository['createCustomer']>[1]) { requireOwner(actor); return this.repository.createCustomer(actor, data); }
  updateCustomer(actor: Actor, id: string, data: Parameters<PlatformRepository['updateCustomer']>[2], version: number) { requireOwner(actor); return this.repository.updateCustomer(actor, id, data, version); }
  projects(actor: Actor, limit: number, after?: PagePosition) { return this.repository.listProjects(actor, limit, after); }
  async project(actor: Actor, id: string) { return await this.repository.getProject(actor, id) ?? notFound(); }
  createProject(actor: Actor, data: Parameters<PlatformRepository['createProject']>[1]) { requireOwner(actor); return this.repository.createProject(actor, data); }
  updateProject(actor: Actor, id: string, data: Parameters<PlatformRepository['updateProject']>[2], version: number) { requireOwner(actor); return this.repository.updateProject(actor, id, data, version); }
  createUser(actor: Actor, customerId: string, data: Parameters<PlatformRepository['createCustomerUser']>[2]) { requireOwner(actor); return this.repository.createCustomerUser(actor, customerId, data); }
  async user(actor: Actor, id: string) { requireOwner(actor); return await this.repository.getUser(id) ?? notFound(); }
  setUserActive(actor: Actor, id: string, active: boolean, version: number) { requireOwner(actor); return this.repository.setUserActive(actor, id, active, version); }
  async membership(actor: Actor, customerId: string, userId: string) { requireOwner(actor); return await this.repository.getMembership(customerId, userId) ?? notFound(); }
  setMembership(actor: Actor, customerId: string, userId: string, data: Parameters<PlatformRepository['setMembership']>[3], version: number) { requireOwner(actor); return this.repository.setMembership(actor, customerId, userId, data, version); }
}

// Explicit customer allowlist. Never spread the internal project record here.
export function customerProject(project: ProjectRecord) {
  return {
    id: project.id, name: project.name, publicUrl: project.publicUrl, cmsUrl: project.cmsUrl,
    connectionSummary: { status: 'not_configured', launchAvailable: false },
  };
}
export function ownerOnly(actor: Actor) { requireOwner(actor); }
export function expectedVersion(value: string | string[] | undefined): number {
  if (value === undefined) throw new DomainError(428, 'PRECONDITION_REQUIRED', 'If-Match is required');
  if (typeof value !== 'string' || !/^"[1-9]\d*"$/.test(value)) throw new DomainError(422, 'VALIDATION', 'Invalid If-Match');
  const result = Number(value.slice(1, -1));
  if (!Number.isSafeInteger(result)) throw new DomainError(422, 'VALIDATION', 'Invalid If-Match');
  return result;
}
