import type { Actor, Admin, Installation, NewAdmin, Settings } from './model.js';
export type PagePosition = { id: string; createdAt: string };
export interface CmsRepository {
  installation(): Promise<Installation>;
  updateSettings(actor: Actor, version: number, data: Partial<Settings>): Promise<Installation>;
  listAdmins(limit: number, position?: PagePosition): Promise<Admin[]>;
  admin(id: string): Promise<Admin>;
  createAdmin(actor: Actor, data: NewAdmin): Promise<Admin>;
  updateAdmin(actor: Actor, id: string, version: number, data: { name?: string; active?: boolean }): Promise<Admin>;
  modules(): Promise<unknown[]>;
}
