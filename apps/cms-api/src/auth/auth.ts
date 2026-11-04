import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Database } from '../database/connection.js';
import type { Config } from '../config.js';
import * as schema from '../database/schema.js';
export function createAuth(db: Database, config: Config) {
  return betterAuth({
    appName: 'Local CMS', baseURL: config.AUTH_BASE_URL, basePath: '/api/v1/auth', secret: config.AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    trustedOrigins: [config.AUTH_BASE_URL, ...config.ALLOWED_ORIGINS],
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, maxPasswordLength: 128 },
    user: { additionalFields: { role: { type: 'string', defaultValue: 'admin', input: false }, active: { type: 'boolean', defaultValue: true, input: false }, authEpoch: { type: 'number', defaultValue: 1, input: false, returned: false } } },
    session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 60, cookieCache: { enabled: false },
      additionalFields: { authEpoch: { type: 'number', defaultValue: 1, input: false }, source: { type: 'string', defaultValue: 'local', input: false } } },
    advanced: { cookiePrefix: config.CMS_COOKIE_PREFIX, useSecureCookies: config.AUTH_BASE_URL.startsWith('https://'),
      ipAddress: { ipAddressHeaders: ['x-cms-remote-ip'] }, database: { generateId: () => randomUUID() },
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
    },
    databaseHooks: { session: { create: { before: async value => {
      const u = (await db.select().from(schema.user).where(eq(schema.user.id, value.userId)))[0];
      if (!u?.active || u.role !== 'admin') return false;
      // A disable/re-enable race cannot revive a session created using an earlier active state.
      return { data: { ...value, authEpoch: u.authEpoch, source: 'local' } };
    } } } },
    rateLimit: { enabled: true, window: 60, max: 20 }, logger: { disabled: true },
  });
}
export type CmsAuth = ReturnType<typeof createAuth>;
