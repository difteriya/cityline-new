export type VersionRange = Readonly<{ min: string; maxExclusive: string }>;
export interface FieldDescriptor { readonly key: string; readonly kind: 'text' | 'richText' | 'media'; readonly localized: boolean; readonly required: boolean }
export interface ContentTypeDescriptor {
  readonly typeKey: string; readonly schemaVersion: number; readonly label: string;
  readonly fields: readonly FieldDescriptor[]; readonly permission: 'admin';
  readonly runtime: 'descriptor_only'; readonly migrationRef: string | null;
  readonly admin: Readonly<{ titleField: string; listFields: readonly string[] }>;
}
export interface ModuleManifest {
  readonly moduleId: string; readonly version: string; readonly license: string;
  readonly coreCompatibility: VersionRange; readonly sdkCompatibility: VersionRange;
  readonly dependencies: Readonly<Record<string, VersionRange>>; readonly optionalDependencies: Readonly<Record<string, VersionRange>>;
  readonly contentTypes: readonly ContentTypeDescriptor[];
  readonly grantRequired: boolean; readonly activationMode: 'required_core' | 'optional';
  readonly migrations: readonly string[]; readonly adminRegistration: readonly string[]; readonly renderRegistration: readonly string[];
  readonly events: readonly string[]; readonly jobs: readonly string[]; readonly settingsSchema: null;
  readonly activationHooks: readonly string[]; readonly deactivationPolicy: 'retain_data';
}
function version(value: string): number[] {
  if (!/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(value)) throw new Error('Invalid registry version');
  const parts = value.split('.').map(Number);
  if (parts.some(p => !Number.isSafeInteger(p))) throw new Error('Invalid registry version');
  return parts;
}
function compare(a: string, b: string): number {
  const left = version(a), right = version(b);
  for (let i = 0; i < 3; i++) { const delta = left[i]! - right[i]!; if (delta) return delta; }
  return 0;
}
function inRange(value: string, range: VersionRange) {
  if (compare(range.min, range.maxExclusive) >= 0) throw new Error('Invalid registry compatibility interval');
  return compare(value, range.min) >= 0 && compare(value, range.maxExclusive) < 0;
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') { for (const child of Object.values(value)) freeze(child); Object.freeze(value); }
  return value;
}
/** Trusted code-first descriptors only. This is not a runtime loader or public module SDK. */
export class Registry {
  readonly manifests: readonly ModuleManifest[];
  constructor(manifests: readonly ModuleManifest[], coreVersion: string, sdkVersion: string) {
    const modules = new Map<string, ModuleManifest>(), types = new Set<string>();
    for (const module of manifests) {
      if (!/^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/.test(module.moduleId) || modules.has(module.moduleId)) throw new Error('Invalid or duplicate module ID');
      version(module.version);
      if (!module.license || !inRange(coreVersion, module.coreCompatibility) || !inRange(sdkVersion, module.sdkCompatibility)) throw new Error('Incompatible registry manifest');
      if (module.activationMode === 'required_core' && (module.moduleId !== 'cms.core' || module.grantRequired)) throw new Error('Invalid core module semantics');
      modules.set(module.moduleId, module);
      for (const type of module.contentTypes) {
        if (!/^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/.test(type.typeKey) || types.has(type.typeKey) || !Number.isSafeInteger(type.schemaVersion) || type.schemaVersion < 1) throw new Error('Invalid or duplicate content type');
        types.add(type.typeKey);
        const fields = new Set<string>();
        for (const field of type.fields) {
          if (!/^[a-z][a-zA-Z0-9]*$/.test(field.key) || fields.has(field.key) || !['text','richText','media'].includes(field.kind) || typeof field.localized !== 'boolean' || typeof field.required !== 'boolean') throw new Error('Invalid field metadata');
          fields.add(field.key);
        }
        if (!fields.has(type.admin.titleField) || type.admin.listFields.some(f => !fields.has(f))) throw new Error('Invalid admin descriptor');
      }
    }
    const visiting = new Set<string>(), visited = new Set<string>();
    const visit = (id: string) => {
      if (visiting.has(id)) throw new Error('Registry dependency cycle');
      if (visited.has(id)) return;
      visiting.add(id);
      const module = modules.get(id)!;
      for (const [dep, range] of Object.entries(module.dependencies)) {
        if (!modules.has(dep) || !inRange(modules.get(dep)!.version, range)) throw new Error('Unavailable registry dependency');
        visit(dep);
      }
      for (const [dep, range] of Object.entries(module.optionalDependencies)) {
        // Validate intervals even if the optional module is absent.
        inRange(module.version, range);
        if (modules.has(dep)) { if (!inRange(modules.get(dep)!.version, range)) throw new Error('Incompatible optional dependency'); visit(dep); }
      }
      visiting.delete(id); visited.add(id);
    };
    for (const id of modules.keys()) visit(id);
    this.manifests = freeze(structuredClone(manifests));
  }
  contentTypes() { return this.manifests.flatMap(m => m.contentTypes.map(t => ({ ...t, moduleId: m.moduleId }))); }
}
