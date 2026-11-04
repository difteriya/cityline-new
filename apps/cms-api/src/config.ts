import { z } from 'zod';

const origin = z.string().url().refine(value => {
  const url = new URL(value);
  return ['http:', 'https:'].includes(url.protocol) && url.origin === value && !url.username && !url.password;
}, 'Expected an explicit HTTP origin without path or credentials');

export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const result = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4200),
    DATABASE_URL: z.string().url().refine(v => /^postgres(ql)?:/.test(v)),
    AUTH_BASE_URL: origin,
    AUTH_SECRET: z.string().min(32).refine(v => !/REPLACE|CHANGE_ME|example/i.test(v)),
    CMS_COOKIE_PREFIX: z.string().regex(/^cms(?:-[a-z0-9-]{1,40})?$/).default('cms'),
    ALLOWED_ORIGINS: z.string().transform(v => v.split(',').map(s => s.trim())).pipe(z.array(origin).min(1)),
  }).safeParse(env);
  if (!result.success) throw new Error(`Invalid configuration fields: ${[...new Set(result.error.issues.map(i => i.path.join('.')))].join(', ')}`);
  const config = result.data;
  if (config.NODE_ENV === 'production' && [config.AUTH_BASE_URL, ...config.ALLOWED_ORIGINS].some(v => !v.startsWith('https://'))) {
    throw new Error('Production origins must use HTTPS');
  }
  return config;
}
export type Config = ReturnType<typeof readConfig>;

