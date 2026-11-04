export type Actor = { id: string; role: 'superadmin' | 'customer' };
export type CooperationStatus = 'active' | 'support' | 'ended';
export type ProjectStatus = 'planned' | 'in_progress' | 'review' | 'live' | 'archived';
export class DomainError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) { super(message); }
}
export function requireOwner(actor: Actor) {
  if (actor.role !== 'superadmin') throw new DomainError(403, 'FORBIDDEN', 'Operation not permitted');
}
export function notFound(): never { throw new DomainError(404, 'NOT_FOUND', 'Resource not found'); }
export function requireVersion(actual: number, expected?: number) {
  if (expected === undefined) throw new DomainError(428, 'PRECONDITION_REQUIRED', 'If-Match is required');
  if (actual !== expected) throw new DomainError(412, 'VERSION_MISMATCH', 'Resource was changed');
}
