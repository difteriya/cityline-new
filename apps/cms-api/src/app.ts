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
import type { Config } from './config.js';
import { DrizzleCmsRepository } from './database/repository.js';
import { user, audit } from './database/schema.js';
import { createAuth } from './auth/auth.js';
import { CmsService } from './application/cms.js';
import { Pagination } from './http/pagination.js';
import { CmsController } from './http/controllers.js';
import { DomainError } from './domain/model.js';
import { SessionGuard, SessionResolver, SafeExceptionFilter, errorResponse } from './http/security.js';
import { email, password } from './http/schemas.js';
import { ContentController, PublishedContentController, CONTENT_DEFINITIONS } from './content/controller.js';
import { ContentRepository } from './content/repository.js';
import type { ContentDefinition } from './content/model.js';
export async function createApplication(config: Config, db: Database, contentDefinitions: readonly ContentDefinition[] = []) {
  const auth = createAuth(db, config), repository = new DrizzleCmsRepository(db), resolver = new SessionResolver(auth, db);
  const entries = new ContentRepository(db);
  if (new Set(contentDefinitions.map(d=>d.typeKey)).size !== contentDefinitions.length) throw new Error('Duplicate content definitions');
  @Module({ controllers: [CmsController, ...(contentDefinitions.length ? [ContentController, PublishedContentController] : [])], providers: [
    {provide:ContentRepository,useValue:entries},{provide:CONTENT_DEFINITIONS,useValue:contentDefinitions},
    { provide: CmsService, useValue: new CmsService(repository) }, { provide: Pagination, useValue: new Pagination(config.AUTH_SECRET) },
    { provide: SessionResolver, useValue: resolver }, SessionGuard,
  ] })
  class ApplicationModule {}
  const adapter = new FastifyAdapter({ logger: false, bodyLimit: 65536, requestTimeout: 15000, trustProxy: false, genReqId: () => randomUUID() });
  const app = await NestFactory.create<NestFastifyApplication>(ApplicationModule, adapter, { logger: false });
  try {
    app.setGlobalPrefix('api/v1'); app.useGlobalFilters(new SafeExceptionFilter());
    const server = adapter.getInstance();
    await server.register(helmet);
    await server.register(cors, { origin: [config.AUTH_BASE_URL, ...config.ALLOWED_ORIGINS], credentials: true, methods: ['GET','POST','PATCH','OPTIONS'], allowedHeaders: ['Content-Type','If-Match','X-Installation-Id'], exposedHeaders: ['ETag','X-Request-Id'] });
    await server.register(rateLimit, { max: 120, timeWindow: 60000 });
    const origins = new Set([config.AUTH_BASE_URL, ...config.ALLOWED_ORIGINS]);
    server.addHook('onRequest', async (request, reply) => {
      reply.header('X-Request-Id', request.id).header('Cache-Control', 'no-store');
      // Browser installation headers never select a database. Reject a mismatched identity instead of silently writing elsewhere.
      if (request.headers['x-installation-id'] !== undefined) {
        const local = await repository.installation();
        if (request.headers['x-installation-id'] !== local.id) { const r = errorResponse(new DomainError(409, 'INSTALLATION_MISMATCH', 'Wrong installation'), request.id); return reply.status(r.status).send(r.body); }
      }
      if (!['GET','HEAD','OPTIONS'].includes(request.method)) {
        if (!request.headers.origin || !origins.has(request.headers.origin) || request.headers['sec-fetch-site'] === 'cross-site') {
          const r = errorResponse(new DomainError(403, 'ORIGIN_REJECTED', 'Request origin rejected'), request.id); return reply.status(r.status).send(r.body);
        }
        if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
          const r = errorResponse(new DomainError(415, 'CONTENT_TYPE_REJECTED', 'JSON content type required'), request.id); return reply.status(r.status).send(r.body);
        }
      }
    });
    server.get('/api/v1/health/live', async () => ({ status: 'ok' }));
    server.get('/api/v1/health/ready', async (request, reply) => {
      try { return await repository.ready(); } catch { return reply.status(503).send({ error: { code: 'NOT_READY', message: 'CMS not ready', requestId: request.id } }); }
    });
    server.all('/api/v1/auth/*', { config: { rateLimit: { max: 20, timeWindow: 60000 } } }, async (request, reply) => {
      try {
        const path = request.url.split('?')[0]!;
        if (path === '/api/v1/auth/get-session' && request.method === 'GET') return { user: await resolver.resolve(request) };
        if (request.method !== 'POST' || !['/api/v1/auth/sign-in/email','/api/v1/auth/sign-out'].includes(path)) throw new DomainError(404, 'NOT_FOUND', 'Resource not found');
        let actorId: string, data: unknown;
        if (path.endsWith('sign-in/email')) {
          const parsed = z.object({ email, password, rememberMe: z.boolean().optional() }).strict().parse(request.body); data = parsed;
          const identity = (await db.select().from(user).where(eq(user.email, parsed.email)))[0];
          if (!identity?.active || identity.role !== 'admin') {
            await hashPassword(parsed.password); throw new DomainError(401, 'INVALID_CREDENTIALS', 'Invalid credentials');
          }
          actorId = identity.id;
        } else { data = z.object({}).strict().parse(request.body ?? {}); actorId = (await resolver.resolve(request)).id; }
        const headers = fromNodeHeaders(request.headers);
        headers.set('x-cms-remote-ip', request.ip);
        // Only configured origin constructs the Fetch URL; Host/forwarded headers are untrusted.
        const response = await auth.handler(new Request(new URL(path, config.AUTH_BASE_URL), { method: request.method, headers, body: JSON.stringify(data) }));
        if (!response.ok) throw new DomainError(response.status === 429 ? 429 : 401, response.status === 429 ? 'RATE_LIMITED' : 'INVALID_CREDENTIALS', response.status === 429 ? 'Too many requests' : 'Invalid credentials');
        const cookies = response.headers.getSetCookie(); if (cookies.length) reply.header('set-cookie', cookies);
        await db.insert(audit).values({ id: randomUUID(), actorId, action: path.endsWith('sign-out') ? 'auth.signed_out' : 'auth.signed_in', resourceId: actorId });
        if (path.endsWith('sign-out')) return { success: true };
        const result = await response.json() as { user: { id: string; name: string; email: string } };
        return { user: { id: result.user.id, name: result.user.name, email: result.user.email, role: 'admin' } };
      } catch (error) { const r = errorResponse(error, request.id); return reply.status(r.status).send(r.body); }
    });
    await app.init(); await server.ready();
    return { app, server, auth, repository, entries };
  } catch (error) { await app.close(); throw error; }
}
