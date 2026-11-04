import { z } from 'zod';
export const idSchema = z.string().uuid();
const name = z.string().trim().min(1).max(160);
export const email = z.string().email().max(254).transform(v => v.toLowerCase());
export const password = z.string().min(12).max(128);
const siteUrl = z.string().url().max(2048).refine(v => {
  try {
    const u = new URL(v);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password && !u.search && !u.hash;
  } catch { return false; }
}, 'Invalid site URL').transform(v => {
  const u = new URL(v);
  // Registration is metadata only. No server-side request is made to this URL.
  return u.href.replace(/\/$/, '');
});
export const customerCreate = z.object({
  displayName: name, contacts: z.object({ email: email.optional(), phone: z.string().max(40).optional() }).strict().default({}),
  cooperationStatus: z.enum(['active', 'support', 'ended']).default('active'),
}).strict();
export const customerUpdate = customerCreate.partial().extend({ active: z.boolean().optional() }).strict().refine(v => Object.keys(v).length > 0);
export const projectCreate = z.object({
  customerId: idSchema, name, publicUrl: siteUrl, cmsUrl: siteUrl,
  projectStatus: z.enum(['planned', 'in_progress', 'review', 'live', 'archived']).default('planned'),
}).strict();
// Moving ownership needs its own future audited workflow; never mass assign customerId.
export const projectUpdate = projectCreate.omit({ customerId: true }).partial().strict().refine(v => Object.keys(v).length > 0);
export const userCreate = z.object({ name, email, password, projectIds: z.array(idSchema).max(100).refine(v => new Set(v).size === v.length) }).strict();
export const membershipUpdate = z.object({ active: z.boolean(), projectIds: z.array(idSchema).max(100).refine(v => new Set(v).size === v.length) }).strict();
export const userUpdate = z.object({ active: z.boolean() }).strict();
export const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().max(2048).optional(),
}).strict();
export type CustomerCreate = z.infer<typeof customerCreate>;
export type CustomerUpdate = z.infer<typeof customerUpdate>;
export type ProjectCreate = z.infer<typeof projectCreate>;
export type ProjectUpdate = z.infer<typeof projectUpdate>;
export type UserCreate = z.infer<typeof userCreate>;
