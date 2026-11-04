import { randomUUID } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { checkMigrations, CORE_VERSION } from '@difcms/cms-api';
import { audit, bootstrapState, installation, moduleActivation, moduleInstallation, user } from '@difcms/cms-api/schema';

/** Explicit operator action against a host-selected connection; never called at startup. */
export async function upgradeCoreMetadata(db, options) {
  if (CORE_VERSION !== '0.1.5' || options?.fromVersion !== '0.1.4' || options?.toVersion !== '0.1.5') throw Error('Unsupported core upgrade');
  if (typeof options.expectedInstallationId !== 'string' || !options.expectedInstallationId) throw Error('Expected installation ID required');
  return db.transaction(async tx => {
    await tx.execute(sql`LOCK TABLE cms_bootstrap_state, cms_installation, cms_module_installation, cms_module_activation, cms_migration IN EXCLUSIVE MODE`);
    await checkMigrations(tx);
    const migrations = await tx.execute(sql`SELECT id, checksum FROM cms_migration ORDER BY id`);
    const expected = [
      ['0003_media', 'b87a7f757ad66a0aeb2841dd4ee7f6e10fc6b155465af4c8d72e8765cb057157'],
      ['0001_foundation', '326fbb2156836d92270973c88cf9f7994e608675d62bba84f22fb420977f2925'],
      ['0002_content', '08d8ac33a77f46c4d3efafc05898cbe5a7d743b939731b5828279006af5d95b1'],
    ];
    if (migrations.rows.length !== expected.length || expected.some(([id, checksum]) => !migrations.rows.some(row => row.id === id && row.checksum === checksum))) throw Error('Unsupported migration baseline');
    const state = await tx.select().from(bootstrapState).where(eq(bootstrapState.id, 1));
    const local = await tx.select().from(installation).where(eq(installation.singleton, 1));
    if (!state[0]?.initialized || local.length !== 1 || local[0].id !== options.expectedInstallationId) throw Error('Installation mismatch or not initialized');
    const active = await tx.select({ id: user.id }).from(user).where(and(eq(user.active, true), eq(user.role, 'admin'))).limit(1);
    const activation = await tx.select().from(moduleActivation).where(eq(moduleActivation.moduleId, 'cms.core'));
    if (!active.length || activation[0]?.active !== true) throw Error('Core/admin state not ready');
    const core = await tx.select().from(moduleInstallation).where(eq(moduleInstallation.moduleId, 'cms.core'));
    if (core[0]?.installedVersion === options.toVersion) return { changed: false, version: options.toVersion };
    if (core[0]?.installedVersion !== options.fromVersion) throw Error('Installed core version mismatch');
    const updated = await tx.update(moduleInstallation).set({ installedVersion: options.toVersion }).where(and(eq(moduleInstallation.moduleId, 'cms.core'), eq(moduleInstallation.installedVersion, options.fromVersion))).returning();
    if (updated.length !== 1) throw Error('Core version changed concurrently');
    await tx.insert(audit).values({ id: randomUUID(), actorId: null, action: 'core.release.upgraded:0.1.4:0.1.5', resourceId: local[0].id });
    return { changed: true, version: options.toVersion };
  });
}
