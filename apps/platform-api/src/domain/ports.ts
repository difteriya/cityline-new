import type { Actor, CooperationStatus, ProjectStatus } from './model.js';
export type CustomerRecord = {
  id: string; displayName: string; contacts: { email?: string; phone?: string };
  cooperationStatus: CooperationStatus; active: boolean; createdAt: Date; version: number;
};
export type ProjectRecord = {
  id: string; customerId: string; name: string; publicUrl: string; cmsUrl: string;
  projectStatus: ProjectStatus; installationId: string | null; createdAt: Date; version: number;
};
export type UserRecord = { id: string; name: string; email: string; active: boolean; role: 'superadmin' | 'customer'; version: number };
export type PagePosition = { createdAt: string; id: string };
export interface PlatformRepository {
  ready(): Promise<void>;
  listCustomers(limit: number, after?: PagePosition): Promise<CustomerRecord[]>;
  getCustomer(id: string): Promise<CustomerRecord | undefined>;
  createCustomer(actor: Actor, data: Omit<CustomerRecord, 'id' | 'createdAt' | 'version' | 'active'>): Promise<CustomerRecord>;
  updateCustomer(actor: Actor, id: string, data: Partial<Pick<CustomerRecord, 'displayName' | 'contacts' | 'cooperationStatus' | 'active'>>, version: number): Promise<CustomerRecord>;
  listProjects(actor: Actor, limit: number, after?: PagePosition): Promise<ProjectRecord[]>;
  getProject(actor: Actor, id: string): Promise<ProjectRecord | undefined>;
  createProject(actor: Actor, data: Pick<ProjectRecord, 'customerId' | 'name' | 'publicUrl' | 'cmsUrl' | 'projectStatus'>): Promise<ProjectRecord>;
  updateProject(actor: Actor, id: string, data: Partial<Pick<ProjectRecord, 'name' | 'publicUrl' | 'cmsUrl' | 'projectStatus'>>, version: number): Promise<ProjectRecord>;
  createCustomerUser(actor: Actor, customerId: string, data: { name: string; email: string; password: string; projectIds: string[] }): Promise<UserRecord>;
  setMembership(actor: Actor, customerId: string, userId: string, data: { active: boolean; projectIds: string[] }, version: number): Promise<{ userId: string; customerId: string; active: boolean; version: number }>;
  getMembership(customerId: string, userId: string): Promise<{ userId: string; customerId: string; active: boolean; version: number } | undefined>;
  getUser(id: string): Promise<UserRecord | undefined>;
  setUserActive(actor: Actor, id: string, active: boolean, version: number): Promise<UserRecord>;
}
