import { pgTable, text, timestamp, boolean, integer, jsonb, primaryKey, uniqueIndex } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
export const user = pgTable('platform_user', {
  id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false), image: text('image'),
  createdAt: createdAt(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  role: text('role', { enum: ['superadmin', 'customer'] }).notNull().default('customer'),
  active: boolean('active').notNull().default(true), version: integer('version').notNull().default(1),
}, t => [uniqueIndex('single_platform_owner').on(t.role).where(sql`${t.role} = 'superadmin'`)]);
export const session = pgTable('platform_session', {
  id: text('id').primaryKey(), expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(), createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ip_address'), userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
});
export const account = pgTable('platform_account', {
  id: text('id').primaryKey(), accountId: text('account_id').notNull(), providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'), refreshToken: text('refresh_token'), idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'), password: text('password'), createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('account_provider_identity').on(t.providerId, t.accountId)]);
export const verification = pgTable('platform_verification', {
  id: text('id').primaryKey(), identifier: text('identifier').notNull(), value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(), createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
export const customers = pgTable('customer', {
  id: text('id').primaryKey(), displayName: text('display_name').notNull(),
  contacts: jsonb('contacts').$type<{ email?: string; phone?: string }>().notNull().default({}),
  cooperationStatus: text('cooperation_status', { enum: ['active', 'support', 'ended'] }).notNull().default('active'),
  active: boolean('active').notNull().default(true), createdAt: createdAt(), version: integer('version').notNull().default(1),
});
export const projects = pgTable('project', {
  id: text('id').primaryKey(), customerId: text('customer_id').notNull().references(() => customers.id),
  name: text('name').notNull(), projectStatus: text('project_status', { enum: ['planned', 'in_progress', 'review', 'live', 'archived'] }).notNull().default('planned'),
  publicUrl: text('public_url').notNull().unique(), cmsUrl: text('cms_url').notNull().unique(),
  installationId: text('installation_id').unique(), createdAt: createdAt(), version: integer('version').notNull().default(1),
});
export const customerMembership = pgTable('customer_membership', {
  userId: text('user_id').notNull().references(() => user.id), customerId: text('customer_id').notNull().references(() => customers.id),
  active: boolean('active').notNull().default(true), version: integer('version').notNull().default(1),
}, t => [primaryKey({ columns: [t.userId, t.customerId] })]);
export const projectMembership = pgTable('project_membership', {
  userId: text('user_id').notNull().references(() => user.id), projectId: text('project_id').notNull().references(() => projects.id),
  customerId: text('customer_id').notNull().references(() => customers.id), active: boolean('active').notNull().default(true),
}, t => [primaryKey({ columns: [t.userId, t.projectId] })]);
export const audit = pgTable('audit_entry', {
  id: text('id').primaryKey(), actorId: text('actor_id'), action: text('action').notNull(),
  resourceId: text('resource_id').notNull(), createdAt: createdAt(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
});
export const bootstrapState = pgTable('bootstrap_state', { id: integer('id').primaryKey(), initialized: boolean('initialized').notNull().default(false) });
