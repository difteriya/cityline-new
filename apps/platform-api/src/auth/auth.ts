import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { randomUUID } from 'node:crypto';
import type { Database } from '../database/connection.js';
import * as schema from '../database/schema.js';
import type { Config } from '../config.js';
import { eq } from 'drizzle-orm';

export function createAuth(db: Database, config: Config) {
  return betterAuth({
    appName: 'Project Platform', baseURL: config.AUTH_BASE_URL, basePath: '/api/v1/auth', secret: config.AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    trustedOrigins: [config.AUTH_BASE_URL, ...config.ALLOWED_ORIGINS],
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, maxPasswordLength: 128 },
    user: { additionalFields: {
      role: { type: 'string', defaultValue: 'customer', input: false },
      active: { type: 'boolean', defaultValue: true, input: false },
    } },
    session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 60, cookieCache: { enabled: false } },
    advanced: {
      // The HTTP adapter overwrites this header with Fastify's verified peer IP.
      ipAddress: { ipAddressHeaders: ['x-platform-remote-ip'] },
      cookiePrefix: 'platform', useSecureCookies: config.NODE_ENV === 'production',
      database: { generateId: () => randomUUID() },
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
    },
    databaseHooks: {
      session: { create: { before: async value => {
        const current = (await db.select({ active: schema.user.active }).from(schema.user).where(eq(schema.user.id, value.userId)))[0];
        return current?.active === true;
      } } },
    },
    // Fastify applies explicit limits before handler execution (including in tests).
    rateLimit: { enabled: true, window: 60, max: 20 },
    logger: { disabled: true },
  });
}
export type PlatformAuth = ReturnType<typeof createAuth>;
