import { pgTable, text, timestamp, boolean, integer, jsonb, uniqueIndex } from 'drizzle-orm/pg-core';
import type { Locale } from '../domain/model.js';
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
export const user = pgTable('cms_local_user', {
  id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false), image: text('image'), createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  role: text('role', { enum: ['admin'] }).notNull().default('admin'), active: boolean('active').notNull().default(true),
  authEpoch: integer('auth_epoch').notNull().default(1), version: integer('version').notNull().default(1),
});
export const session = pgTable('cms_local_session', {
  id: text('id').primaryKey(), expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(), createdAt: createdAt(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ip_address'), userAgent: text('user_agent'), userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  authEpoch: integer('auth_epoch').notNull().default(1), source: text('source', { enum: ['local'] }).notNull().default('local'),
});
export const account = pgTable('cms_local_account', {
  id: text('id').primaryKey(), accountId: text('account_id').notNull(), providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'), refreshToken: text('refresh_token'), idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }), refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'), password: text('password'), createdAt: createdAt(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('cms_account_provider_identity').on(t.providerId, t.accountId)]);
export const verification = pgTable('cms_local_verification', {
  id: text('id').primaryKey(), identifier: text('identifier').notNull(), value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(), createdAt: createdAt(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
export const installation = pgTable('cms_installation', {
  singleton: integer('singleton').primaryKey(), id: text('id').notNull().unique(), siteName: text('site_name').notNull(),
  defaultLocale: text('default_locale', { enum: ['az'] }).notNull().default('az'),
  enabledLocales: jsonb('enabled_locales').$type<Locale[]>().notNull().default(['az','ru','en']),
  adminLocale: text('admin_locale', { enum: ['az'] }).notNull().default('az'), centralCatalogRef: text('central_catalog_ref'),
  createdAt: createdAt(), version: integer('version').notNull().default(1),
});
export const bootstrapState = pgTable('cms_bootstrap_state', { id: integer('id').primaryKey(), initialized: boolean('initialized').notNull().default(false) });
export const moduleInstallation = pgTable('cms_module_installation', {
  moduleId: text('module_id').primaryKey(), installedVersion: text('installed_version').notNull(), installedAt: timestamp('installed_at', { withTimezone: true }).notNull().defaultNow(),
});
export const moduleGrant = pgTable('cms_module_grant', {
  moduleId: text('module_id').primaryKey().references(() => moduleInstallation.moduleId), grantVersion: integer('grant_version').notNull(),
  acceptedGrantId: text('accepted_grant_id').notNull(),
});
export const moduleActivation = pgTable('cms_module_activation', {
  moduleId: text('module_id').primaryKey().references(() => moduleInstallation.moduleId), active: boolean('active').notNull().default(false),
});
export const audit = pgTable('cms_audit', {
  id: text('id').primaryKey(), actorId: text('actor_id'), action: text('action').notNull(), resourceId: text('resource_id').notNull(), createdAt: createdAt(),
});
