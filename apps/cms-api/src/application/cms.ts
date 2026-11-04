import type { CmsRepository, PagePosition } from '../domain/ports.js';
import { requireAdmin, type Actor, type NewAdmin, type Settings } from '../domain/model.js';
import { CORE_VERSION, registry } from '../registry.js';
/** Use cases depend on a port; HTTP and SQL do not enter domain rules. */
export class CmsService {
  constructor(private readonly repository: CmsRepository) {}
  async installation(actor: Actor) { requireAdmin(actor); return { ...await this.repository.installation(), coreVersion: CORE_VERSION }; }
  async settings(actor: Actor, version: number, data: Partial<Settings>) { requireAdmin(actor); return { ...await this.repository.updateSettings(actor, version, data), coreVersion: CORE_VERSION }; }
  admins(actor: Actor, limit: number, after?: PagePosition) { requireAdmin(actor); return this.repository.listAdmins(limit, after); }
  admin(actor: Actor, id: string) { requireAdmin(actor); return this.repository.admin(id); }
  createAdmin(actor: Actor, data: NewAdmin) { requireAdmin(actor); return this.repository.createAdmin(actor, data); }
  updateAdmin(actor: Actor, id: string, version: number, data: { name?: string; active?: boolean }) { requireAdmin(actor); return this.repository.updateAdmin(actor, id, version, data); }
  contentTypes(actor: Actor) { requireAdmin(actor); return { items: registry.contentTypes(), runtime: 'descriptor_only', entriesAvailable: false }; }
  async modules(actor: Actor) { requireAdmin(actor); return { items: await this.repository.modules(), activationSupported: false }; }
}
