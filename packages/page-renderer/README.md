# Müstəqil public renderer

2026-10-17 yeniləməsi: CMS content/draft/revision/publish API-si, canlı builder inteqrasiyası və 20 yeni standart widget hazırdır. Cari composition, başlatma və test sübutları üçün [CMS inteqrasiya sənədini](../../docs/agents/07-cms-integration.md) oxuyun. Aşağıdakı A1/Agent 6 qeydləri əvvəlki təhvil sərhədini göstərir.


Agent 6 · 2026-10-17 · SSR-safe React ESM kitabxanası. React peer-dən başqa production asılılığı yoxdur. Editor/dnd-kit/browser API/fetch/storage import etmir. CSS lokal paket faylıdır.

```powershell
npm ci --ignore-scripts --no-audit --no-fund --cache .cache/npm
npm run typecheck
npm test
npm run build
```

```tsx
import { PageRenderer, renderReport } from '@cityline/page-renderer';
import '@cityline/page-renderer/style.css';
const report = renderReport(page, 'ru', persistedApproval, resolveLocalData);
<PageRenderer page={page} locale="ru" localeApproved={persistedApproval}
  resolveData={resolveLocalData} headingPolicy="hero-h1" />
```

Server/client eyni JSON, locale və pure resolver-dən eyni DOM alır. Locale report metadata **hint**-dir, öz-özünə robots/canonical/hreflang/sitemap və route yaratmır. Host persisted admin approval və source revision ilə hazır statusu təmin etməli, `canIndex=false` halında müqavilənin noindex,follow/AZ canonical siyasətini tətbiq etməlidir. Required tərcümələr + explicit admin approval olmadan ready deyil. AZ source dəyişməsinə görə approval invalidation CMS məsuliyyətidir.

## Exact v1 wire format

```ts
type Locale = 'az' | 'ru' | 'en';
interface Page {
  builderSchemaVersion: 1;
  pageId: string; // UUID
  sections: Section[];
}
interface Section {
  id: string; // UUID, reorder/locale stable, duplicate generates new UUID
  type: string;
  componentVersion: number;
  props: Record<string, Json>;
  localizedProps: Partial<Record<Locale, Record<string, string | null>>>;
  visibility: { desktop: boolean; mobile: boolean };
  dataBindings: Record<string, {
    kind: 'local-entry'; typeKey: string; entryId: string; // local UUID
  }>;
}
```

Müqavilənin top-level `builderSchemaVersion` adı qorunub (fərqli `schemaVersion` uydurulmayıb). visibility və typed binding shape normativ sənəddə ətraflı deyildi; yuxarıdakı konservativ app-local v1 representation seçilib. Shared contracts package deyil; Agent 1 gələcək executable contract-a keçirəndə explicit versioned migration koordinasiya etməlidir. Sectionların hamısı v1-də required sayılır: unknown üçün optional marker əlavə olunmayıb. Unknown type/version təhlükəsiz JSON props payload ilə saxlanır; publish bloklanır. Naməlum builderSchemaVersion/rootfields rədd edilir. Nested containers/shared revision refs bu paketdə yoxdur.

`validatePage(unknown, registry?)` → `{page?,diagnostics,canPublish}`. Valid known və safe unknown section üçün page qalır; malformed/unsafe payload page qaytarmır. `importPage(string,registry?)` eyni yoxlama + 256 KiB UTF8 limit; `exportPage(Page)` deterministik pretty JSON. Validator saf/deterministikdir, inputu dəyişmir. Diaqnostika `{path,code,message}`-dir. `resolveField(section,key,locale)` → `{value,fallback}`; null/missing AZ, optional empty qorunur. `createSection`, `addSection`, `reorderSection`, `duplicateSection` saf model əməliyyatlarıdır, create/duplicate UUID yaratma inputu optional olaraq verilə bilər.

`localeReport(Page,locale,approved?,registry?)`: fallbacks field path list, requiredComplete, canIndex, status ready/fallback, robots, canonicalLocale. `renderReport` əvvəl validation edir, sonra typed dependency `{entryId,version}` və unresolved section.field list-i qaytarır. Unknown/invalid/unresolved varsa canPublish=false. Bu yoxlama backend publish qərarı deyil. Page revision/version müqavilə envelope-unda saxlanmalıdır; renderer pageId/builderSchemaVersion və dependency versions verir, page revision uydurmur. Cache key host tərəfindən gerçek page revision + locale + renderer release + dependency revision-lardan qurulur.

`DataResolver = (Readonly<LocalReference>) => {content:string,version:string} | undefined`. Sinxron pure, yalnız hazır local published view üzərində map lookup üçün; şəbəkə fetch/render side effect yazmayın. Qiymət page props-a kopyalanmır; resolution yoxdursa placeholder görünür, heç bir nümunə qiymət çıxmır. Host məzmunu/permission scope-u və dependency revision freshness-i yoxlayır. Structured-data binding UI authoring və Cityline tarif projection adapteri gələcək Agent 7 scope-udur.

## Trusted code-first extensibility

`coreManifests` hər type üçün controls/schema (`key,label,kind,required,localized`), supportedVersions, rendererRef, migrations reference array verir. `RendererExtension = {manifest, render(SectionViewProps)}` host developer tərəfindən verilir; eyni `extensions` renderer/builder-ə verilməlidir. `validateRegistry([...coreManifests,...extensions.map(x=>x.manifest)])` duplicate type/version/control və invalid control grammar diaqnostikası qaytarır. Bir manifest həmin type-ın bütün supported versions-ını birləşdirir; duplicate type ayrı manifest kimi qeyd edilmir. V1 control grammar plain text/textarea və shared safe URL-dir; richtext/image/CSS/HTML/remote SQL/fetch yoxdur. JSON payload kodu və renderer quraşdırmır. Trusted extension React renderer XSS təhlükəsizliyinə özü də əməl etməlidir, raw HTML yaratmamalıdır.

Core v1 üçün migration yoxdur (`migrations: []`); avtomatik version upgrade edilmir. Gələcək migration saf deterministik transform + backup + ayrıca test tələb edir. ComponentVersion təkcə artırılaraq migrated elan olunmur. Local extensions trusted source kodu sayılsa da unknown version fallback diagnostics qalır.

## Semantika və təhlükəsizlik

Hero ilk instance h1, sonrakılar h2; `headingPolicy="external-h1"` hostun h1-i varsa bütün hero-ları h2 edir. FAQ native details/summary. React text nodes plain text escape edir; validator HTML/script və numeric entity payload-u strict rədd edir. Təhlükəsiz href allowlist root-relative single slash, HTTPS credentialsiz URL, simple hash/mailto/tel; javascript/data/protocol-relative/http/backslash/control characters yoxdur. Visibility desktop/mobile CSS token-ləridir; public HTML-də məzmun qalır, authorization deyil.

Renderer `SectionView` aşağı səviyyəli trusted validated-section API-sidir; untrusted object üçün əvvəl validatePage istifadə edin. Public `PageRenderer` və renderReport invalid inputa diaqnostika qaytarır. Styling explicit import edilməlidir. CSS responsive600px breakpoint; builder mobilepreview həmin semantikanı ayrıca local override edir. No external font/image/assets.

## Qəbul sərhədi

[RENDERER-CONTEXT](RENDERER-CONTEXT.md), [THIRD-PARTY](THIRD-PARTY.md) və [Agent 6 handoff](../../docs/agents/06-page-builder.md). Private UNLICENSED own package, exact npm lock + license inventory/source snapshot daxildir. Production PG/HTTPS, database publishing, actual Cityline migration, complete SEO routes, media and independent QA NOT RUN. DB/schema migration yoxdur; geri dönüş uyğun library + əvvəlki JSON backup-dır.
