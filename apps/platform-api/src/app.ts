import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { randomUUID } from 'node:crypto';
import { fromNodeHeaders } from 'better-auth/node';
import { hashPassword } from 'better-auth/crypto';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import type { Database } from './database/connection.js';
import { DrizzlePlatformRepository } from './database/repository.js';
import { audit, user } from './database/schema.js';
import { createAuth } from './auth/auth.js';
import { PlatformService } from './application/platform.js';
import { Pagination } from './http/pagination.js';
import { CustomerController, MeController, OwnerController } from './http/controllers.js';
import { DomainError } from './domain/model.js';
import { SessionGuard, SessionResolver, OwnerGuard, SafeExceptionFilter, errorResponse } from './http/security.js';
import { email, password } from './http/schemas.js';
import type { Config } from './config.js';

export async function createApplication(config: Config, db: Database) {
  const auth = createAuth(db, config);
  const repository = new DrizzlePlatformRepository(db);
  const resolver = new SessionResolver(auth, db);
  @Module({
    controllers: [OwnerController, CustomerController, MeController],
    providers: [
      { provide: PlatformService, useValue: new PlatformService(repository) },
      { provide: Pagination, useValue: new Pagination(config.AUTH_SECRET) },
      { provide: SessionResolver, useValue: resolver }, SessionGuard, OwnerGuard,
    ],
  })
  class ApplicationModule {}
  const adapter = new FastifyAdapter({ logger: false, bodyLimit: 65536, requestTimeout: 15000, trustProxy: false, genReqId: () => randomUUID() });
  const app = await NestFactory.create<NestFastifyApplication>(ApplicationModule, adapter, { logger: false });
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new SafeExceptionFilter());
  const server = adapter.getInstance();
  await server.register(helmet);
  await server.register(cors, {
    origin: [config.AUTH_BASE_URL, ...config.ALLOWED_ORIGINS], credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'], allowedHeaders: ['Content-Type', 'If-Match'],
    exposedHeaders: ['ETag', 'X-Request-Id'],
  });
  await server.register(rateLimit, { max: 120, timeWindow: 60000 });
  const allowedOrigins = new Set([config.AUTH_BASE_URL, ...config.ALLOWED_ORIGINS]);
  server.addHook('onRequest', async (request, reply) => {
    reply.header('X-Request-Id', request.id).header('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const origin = request.headers.origin;
      if (!origin || !allowedOrigins.has(origin) || request.headers['sec-fetch-site'] === 'cross-site') {
        const value = errorResponse(new DomainError(403, 'ORIGIN_REJECTED', 'Request origin rejected'), request.id);
        return reply.status(value.status).send(value.body);
      }
      if (!request.headers['content-type']?.startsWith('application/json')) {
        const value = errorResponse(new DomainError(415, 'CONTENT_TYPE_REJECTED', 'JSON content type required'), request.id);
        return reply.status(value.status).send(value.body);
      }
    }
  });
  server.get('/api/v1/health/live', async () => ({ status: 'ok' }));
  server.get('/api/v1/health/ready', async (request, reply) => {
    try { await repository.ready(); return { status: 'ready' }; }
    catch { return reply.status(503).send({ error: { code: 'DEPENDENCY_UNAVAILABLE', message: 'Service unavailable', requestId: request.id } }); }
  });
  // Deliberate route allowlist: no registration, profile update, account-linking or role mutation endpoint.
  server.all('/api/v1/auth/*', { config: { rateLimit: { max: 20, timeWindow: 60000 } } }, async (request, reply) => {
    try {
      const path = request.url.split('?')[0];
      if (path === '/api/v1/auth/get-session' && request.method === 'GET') {
        const actor = await resolver.resolve(request); return { user: actor };
      }
      if (request.method !== 'POST' || !['/api/v1/auth/sign-in/email', '/api/v1/auth/sign-out'].includes(path!)) {
        throw new DomainError(404, 'NOT_FOUND', 'Resource not found');
      }
      let actorId: string | undefined;
      let data: unknown;
      if (path === '/api/v1/auth/sign-in/email') {
        data = z.object({ email, password, rememberMe: z.boolean().optional() }).strict().parse(request.body);
        const identity = (await db.select({ id: user.id, active: user.active }).from(user).where(eq(user.email, (data as { email: string }).email)))[0];
        // Keep unknown/disabled login response identical; password verification remains Better Auth's responsibility.
        if (!identity?.active) {
          // One scrypt operation, matching the credential-verification cost for existing users.
          // No session can be issued for an unknown/disabled identity.
          await hashPassword((data as { password: string }).password);
          throw new DomainError(401, 'INVALID_CREDENTIALS', 'Invalid credentials');
        }
        actorId = identity.id;
      } else {
        data = z.object({}).strict().parse(request.body ?? {});
        actorId = (await resolver.resolve(request)).id;
      }
      // Never construct the upstream URL from Host or forwarded client headers.
      const authHeaders = fromNodeHeaders(request.headers);
      authHeaders.set('x-platform-remote-ip', request.ip);
      const response = await auth.handler(new Request(new URL(path!, config.AUTH_BASE_URL), {
        method: request.method, headers: authHeaders, body: JSON.stringify(data),
      }));
      for (const cookie of response.headers.getSetCookie()) reply.header('set-cookie', [...(reply.getHeader('set-cookie') as string[] | undefined ?? []), cookie]);
      if (!response.ok) {
        const status = response.status === 429 ? 429 : 401;
        throw new DomainError(status, status === 429 ? 'RATE_LIMITED' : 'INVALID_CREDENTIALS', status === 429 ? 'Too many requests' : 'Invalid credentials');
      }
      await db.insert(audit).values({ id: randomUUID(), actorId, action: path!.endsWith('sign-out') ? 'auth.signed_out' : 'auth.signed_in', resourceId: actorId! });
      if (path!.endsWith('sign-out')) return { success: true };
      const value = await response.json() as { user: { id: string; name: string; email: string } };
      return { user: { id: value.user.id, name: value.user.name, email: value.user.email } };
    } catch (error) {
      const value = errorResponse(error, request.id); return reply.status(value.status).send(value.body);
    }
  });
  await app.init();
  await server.ready();
  return { app, server, auth, repository };
}
