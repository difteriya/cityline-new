import { Registry, type ModuleManifest } from './domain/registry.js';
import { readFileSync } from 'node:fs';
// Build location dist/registry.js and source location src/registry.ts both resolve app package.json.
export const CORE_VERSION: string = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
export const SDK_VERSION = '0.1.0';
export const coreManifest: ModuleManifest = {
  moduleId: 'cms.core', version: CORE_VERSION, license: 'UNLICENSED',
  coreCompatibility: { min: '0.1.0', maxExclusive: '0.2.0' }, sdkCompatibility: { min: '0.1.0', maxExclusive: '0.2.0' },
  dependencies: {}, optionalDependencies: {}, grantRequired: false, activationMode: 'required_core',
  contentTypes: [{ typeKey: 'cms.page', schemaVersion: 1, label: 'Page', permission: 'admin', runtime: 'descriptor_only', migrationRef: null,
    fields: [{ key: 'title', kind: 'text', localized: true, required: true }, { key: 'body', kind: 'richText', localized: true, required: false }],
    admin: { titleField: 'title', listFields: ['title'] } }],
  migrations: ['0001_foundation'], adminRegistration: [], renderRegistration: [], events: [], jobs: [], settingsSchema: null,
  activationHooks: [], deactivationPolicy: 'retain_data',
};
export const registry = new Registry([coreManifest], CORE_VERSION, SDK_VERSION);
