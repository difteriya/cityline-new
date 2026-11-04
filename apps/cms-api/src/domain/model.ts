export class DomainError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) { super(message); }
}
export type Actor = { id: string; role: 'admin' };
export type Locale = 'az' | 'ru' | 'en';
export type Settings = { siteName: string; defaultLocale: 'az'; enabledLocales: Locale[]; adminLocale: 'az' };
export type Installation = Settings & { id: string; centralCatalogRef: string | null; version: number; createdAt: Date };
export type Admin = { id: string; name: string; email: string; role: 'admin'; active: boolean; version: number; createdAt: Date };
export type NewAdmin = { name: string; email: string; password: string };
export function requireAdmin(actor: Actor) {
  if (actor.role !== 'admin') throw new DomainError(403, 'FORBIDDEN', 'Permission denied');
}
export function expectedVersion(header: unknown): number {
  if (header === undefined) throw new DomainError(428, 'PRECONDITION_REQUIRED', 'If-Match required');
  if (typeof header !== 'string' || !/^"[1-9][0-9]*"$/.test(header)) throw new DomainError(422, 'INVALID_PRECONDITION', 'Invalid If-Match');
  const version = Number(header.slice(1, -1));
  if (!Number.isSafeInteger(version)) throw new DomainError(422, 'INVALID_PRECONDITION', 'Invalid If-Match');
  return version;
}
export function checkVersion(actual: number, expected: number) {
  if (actual !== expected) throw new DomainError(412, 'VERSION_CONFLICT', 'Resource changed');
}
