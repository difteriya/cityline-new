import { Catch, Injectable, Inject, type CanActivate, type ExecutionContext, type ExceptionFilter, type ArgumentsHost, HttpException } from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import { eq } from 'drizzle-orm';
import { ZodError } from 'zod';
import type { FastifyRequest, FastifyReply } from 'fastify';
import type { Actor } from '../domain/model.js';
import { DomainError, requireOwner } from '../domain/model.js';
import type { Database } from '../database/connection.js';
import type { PlatformAuth } from '../auth/auth.js';
import { user } from '../database/schema.js';

export type AuthenticatedRequest = FastifyRequest & { actor: Actor };
export class SessionResolver {
  constructor(readonly auth: PlatformAuth, readonly db: Database) {}
  async resolve(request: FastifyRequest): Promise<Actor> {
    const result = await this.auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!result) throw new DomainError(401, 'UNAUTHENTICATED', 'Authentication required');
    // Always use current persisted state, never a cached role/client claim.
    const current = (await this.db.select({ id: user.id, role: user.role, active: user.active }).from(user).where(eq(user.id, result.user.id)))[0];
    if (!current?.active) throw new DomainError(401, 'UNAUTHENTICATED', 'Authentication required');
    return { id: current.id, role: current.role };
  }
}
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(SessionResolver) private readonly sessions: SessionResolver) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.actor = await this.sessions.resolve(request); return true;
  }
}
@Injectable()
export class OwnerGuard implements CanActivate {
  canActivate(context: ExecutionContext) { requireOwner(context.switchToHttp().getRequest<AuthenticatedRequest>().actor); return true; }
}
export function errorResponse(error: unknown, requestId: string) {
  if (error instanceof DomainError) return { status: error.status, body: { error: { code: error.code, message: error.message, requestId } } };
  if (error instanceof ZodError) return { status: 422, body: { error: { code: 'VALIDATION', message: 'Invalid request', requestId, fieldErrors: error.issues.map(i => ({ path: i.path.join('.'), code: i.code, message: 'Invalid value' })) } } };
  // Drizzle wraps database errors; inspect only the code and never serialize SQL/params.
  const code = (error as { cause?: { code?: string }; code?: string })?.cause?.code ?? (error as { code?: string })?.code;
  if (code === '23505') return { status: 409, body: { error: { code: 'CONFLICT', message: 'Resource already exists', requestId } } };
  if (code === '23503') return { status: 409, body: { error: { code: 'REFERENCE_CONFLICT', message: 'Invalid resource relationship', requestId } } };
  const status = error instanceof HttpException ? error.getStatus() : (error as { statusCode?: number })?.statusCode;
  if (status && status >= 400 && status < 500) return { status, body: { error: { code: status === 404 ? 'NOT_FOUND' : status === 429 ? 'RATE_LIMITED' : 'REQUEST_REJECTED', message: 'Request rejected', requestId } } };
  return { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'Internal server error', requestId } } };
}
@Catch()
export class SafeExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp(); const req = http.getRequest<FastifyRequest>();
    const result = errorResponse(error, req.id);
    http.getResponse<FastifyReply>().status(result.status).send(result.body);
  }
}
