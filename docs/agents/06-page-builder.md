# Agent 6 — hazır bölməli builder və müstəqil renderer

updatedAt: 2026-10-17 (Asia/Baku); owner: Agent 6; status: implemented / developer-verified; production release və müstəqil QA NOT RUN.

## Scope və ownership

İstifadəçinin ayrıca icazə verdiyi Agent 6 işi tamamlandı. Yalnız `packages/page-builder/**`, `packages/page-renderer/**` və bu handoff yaradıldı. Digər tətbiqlər, `packages/ui`, root müqavilə/konfiqurasiya və mövcud preview serverləri/credential faylları dəyişdirilmədi. Yeni agent, subagent və chat başladılmadı; git init/commit edilmədi. Koordinator yalnız kök status sənədlərini özü yeniləyir.

İşləyən nəticə: reusable controlled React editor, ayrıca SSR-safe public renderer, exact v1 JSON modeli və runtime validation, AZ/RU/EN field fallback, flat hazır bölmələr, real pointer/touch/keyboard drag and drop, inspector, undo/redo, manual JSON import/export və 5373 portunda ayrıca development showcase. Mövcud CMS API-də content entry persistence/publish olmadığı üçün database save, autosave, publish və CMS admin route inteqrasiyası yaradılmadı. Preview yalnız RAM-dadır, reload və Vite full reload zamanı sıfırlanması UI-də açıq bildirilir.

Frontend-design və vercel-react-best-practices skill-ləri istifadə edildi. `idarə.` isti ağ/navy/teal dizayn ailəsi, sistem fontu və lokal asset-lər saxlanıldı. Runtime-da CDN/font xidməti, mərkəzi hesab, şəbəkə fetch-i, paid API və trial kredit asılılığı yoxdur.

## Təhvil xəritəsi

- [Builder README](../../packages/page-builder/README.md): quraşdırma, reusable controlled API və gələcək Agent 5 inteqrasiyası.
- [Builder konteksti](../../packages/page-builder/BUILDER-CONTEXT.md): kod, dirty/history, əlçatanlıq, test və məhdudiyyətlər.
- [Renderer README](../../packages/page-renderer/README.md): exact JSON schema, typed data resolver, registry/extensions, locale/SEO hints və SSR API.
- [Renderer konteksti](../../packages/page-renderer/RENDERER-CONTEXT.md): model/renderer sərhədi və test sübutları.
- Hər iki paketdə `THIRD-PARTY.md`, `LICENSE-INVENTORY.json`, app-local `package-lock.json`, source snapshot və yeniləmə skriptləri var.

Public kitabxana `dist/` ESM + declaration çıxışıdır. `page-builder/preview-dist/` yalnız showcase build-dir. Əvvəl renderer `npm ci` + build, sonra builder `npm ci` + build edilməlidir. Renderer yalnız React peer istifadə edir; public renderer bundle-da editor/dnd-kit dependency yoxdur. Builder React/ReactDOM peers-i hostun eyni React nüsxəsi ilə işləməlidir.

## İşləyən davranış və konservativ qərarlar

Contract field adı `builderSchemaVersion` saxlanıldı; pageId və section id UUID-dir. ID reorder/locale/undo zamanı dəyişmir, duplicate yeni UUID və deep copy yaradır. Flat hero, plain text, üç feature card, iki FAQ və CTA hazırdır. Hero-nun ilk instance-ı h1, sonrakıları h2; host h1-i varsa external-h1 policy var. FAQ native details/summary-dir. Plain text rich text/Lexical kimi təqdim edilmir.

Controls, supported versions, renderer ref və migration ref siyahısı trusted code-first manifest-dədir. Host extension manifest+React render verir; palette/inspector da bu reyestrdən yaranır. Duplicate type/control/version registration diaqnostika verir. JSON kod quraşdırmır. Unknown component/version təhlükəsiz payload-la lossless qalır; diaqnostika görünür və canPublish=false olur. V1-də bütün section-lar required sayılır. Core üçün migration yoxdur; avtomatik version upgrade və ya köhnə kontentin çevrilməsi iddia edilmir.

Visibility `{desktop:boolean,mobile:boolean}`, binding `{kind:'local-entry',typeKey,entryId}` shape-i normativ sənəddə detallanmadığı üçün konservativ app-local representation seçilib və README-də sənədləşdirilib; shared contract dəyişdirilməyib. Arbitrary SQL/fetch/JS/CSS/HTML qəbul edilmir. JSON import max256KiB, max60 section, max12 recursive level, max12000 simvol string, strict keys/UUID/URI/prototype və HTML diaqnostikaları verir. Safe links single root-relative, HTTPS credentialsiz, simple hash/mailto/tel ilə məhduddur.

LocalizedProps AZ/RU/EN eyni strukturdan istifadə edir. Null/missing AZ fallback, optional açıq boş string intentional empty-dir. AZ və digər dil mətnləri heç vaxt bir-birinə köçürülüb overwrite edilmir. Required mətnin typing zamanı müvəqqəti boş qalması controlled state-də qorunur; strict JSON import valid required fields tələb edir. Ready/canIndex yalnız tələb olunan tərcümələr + explicit admin approval inputu ilə hint olur. Real persisted approval/source revision invalidation, robots/canonical/hreflang/sitemap route tətbiqi gələcək CMS/Agent 7 məsuliyyətidir.

Typed data binding render zamanı yalnız explicit pure synchronous local resolver ilə oxunur. Resolve yoxdursa placeholder və unresolved dependency diaqnostikası verilir; qiymət uydurulmur/kopyalanmır. Dependency revision versiyaları report-dadır, host cache key-ə actual page revision ilə əlavə etməlidir. Data binding authoring UI, Cityline tarif projection adapteri və actual published-data service bu paketə daxil deyil.

## Snapshot və mühit

Windows, Node24.15.0, npm11.12.1. React/ReactDOM19.3.1, @types19.3.0, TypeScript7.0.2, Vite8.3.4, Vitest5.0.5. Dnd-kit core6.3.1, sortable10.0.0, utilities3.2.2 exact installed metadata və MIT LICENSE ilə yoxlanıb. Builder private UNLICENSED; renderer də own private UNLICENSED-dir. MPL-2.0 lightningcss devtool distribution öhdəlikləri THIRD-PARTY-də qeyd edilib; dependency source patch edilməyib. Npm audit NOT RUN.

- Builder snapshot: `6c2f4ca433ac81f0da667f25a10c18b3a9b58fe11643cea1ece00194463dbe27`, 21 fayl.
- Renderer snapshot: `92163acd71776b660be3a6828dac228f46c30896eede33a92389222dd2e4bd5f`, 16 fayl.

Snapshot source/test/config/manifest/lock/doc/license inventory fayllarının SHA256-larını saxlayır; node_modules/dist/preview-dist/cache/secrets və snapshot-un özü xaricdir. Bu handoff paket snapshot-larından kənardadır. Runtime son suite/build ilə eynidir, sonradan yalnız docs/inventory/snapshot tamamlandı.

## Qəbul sübutları

| Yoxlama | Nəticə |
|---|---|
| Renderer unit/schema/SSR suite | PASS — 2 file,30/30; 2026-10-17 18:23:40 Asia/Baku,463ms |
| Builder component/history suite | PASS — 2 file,12/12; 2026-10-17 18:23:42 Asia/Baku,4.40s |
| Hər iki package typecheck/build | PASS — final suite-dən sonra; renderer tsc ESM/declarations, builder tsc+Vite+tsc library |
| Standalone preview build | PASS —27module; JS296.08kB/gzip93.94kB, CSS11.07kB/gzip2.92kB |
| License inventory | PASS — renderer87locked/43installed/6direct; builder146locked/102installed/15direct;0review |
| Koordinator actual pointer drag | PASS — palette FAQ əlavə; list handle ilə features1→2 |
| Koordinator actual keyboard drag | PASS — Space→ArrowUp→Space features2→1; Space→Escape IDs və clean undo history qorunur |
| Koordinator editor flows | PASS — AZ edit, RU öz tərcüməsi/AZ qorunması; duplicate yeni ID; remove cancel/confirm; undo eyni ID-ni bərpa edir, redo işləyir |
| Koordinator actual JSON export/import | PASS — browser download, file chooser ilə import; AZ/RU və IDs bərpa edildi |
| Koordinator responsive/render preview | PASS — desktop actual+mobilpreview cards stacked, mobilehidden section görünmür; actual390 viewport document scrollWidth375, overflow yoxdur |
| Touch hardware cihazda native gesture | NOT RUN — touch-capable PointerSensor/handle-only CSS implementasiya edilib, real device sübutu yoxdur |
| Formal axe/Lighthouse və Agent10 QA | NOT RUN |
| Production PostgreSQL/HTTPS/backup/iki deployment | NOT RUN |
| CMS DB save/publish/media/revisions/SSO/full SEO | NOT IMPLEMENTED / NOT RUN |

Developer testlər stable ids/deep copy/roundtrip, locale fallback/nonmutation/optional empty, unknown version lossless, XSS/prototype/URI/oversize/shape/ref validation, custom registry, malformed-input SSR, deterministic HTML/one h1/FAQ/visibility və explicit dependency versions yoxlayır. Component testlər controlled update, savedValue dirty reset, palette add, property typing/undo/redo, locale preservation, native confirmation focus, preview, unknown diagnostic, canceled keyboard drag/history, visibility və file size rejection yoxlayır. Komponent testlər real layout drag sübutu kimi təqdim edilmir; yuxarıdakı ayrıca CUA sınağı onu tamamlayır. Koordinator şəkilləri root `.cache/screenshots/page-builder-desktop.png` və `page-builder-mobile.png`-dır.

İlkin component run9/11PASS idi: accessible name whitespace və bir neçə status region selector expectation-u düzəldildi; final12/12PASS. İlkin builder build CSS module declaration olmadığı üçün FAIL idi, vite/client declaration ilə düzəldi. Bir ilkin root npm əmri rootmanifest olmadığından FAIL oldu; yoxlamalar app-local davam etdi. İcra edilməyənə PASS yazılmayıb. Sandbox uncached install/subprocess access exact app-local npm cache ilə escalation vasitəsilə aparıldı, global npm config dəyişmədi.

## Migrasiya, məlumat və davam

Bu paket DB/schema migrasiyası və production məlumat dəyişikliyi yaratmır. Manual JSON export backup saxlanmalıdır; geri dönüş uyğun əvvəlki library artefaktı + JSON backup-dır. Existing content conversion avtomatik yoxdur. Secrets tələb edilmir. Renderer responsive hide public HTML-dəki məzmunu məxfiləşdirmir; backend authorization əvəzi deyil.

Agent 5 gələcək authenticated local entry adapteri, revision/ETag save/conflict handling, route/reload guard və persisted locale approval əlavə etdikdə bu controlled API-ni consume edə bilər. Agent 4 həmin backend capability-ni ayrıca implementasiya etməlidir; eyni runtime validation serverdə tətbiq olunmalı, UI canPublish authority sayılmamalıdır. Agent 7 real content/tariff projection və SEO routing; Agent 10 ayrıca müstəqil QA aparmalıdır. Digər agentlər bu təhvil daxilində başladılmayıb.

Koordinator üçün development preview `http://127.0.0.1:5373/`, öz exec session `43868` açıq saxlanıldı. Mövcud platforma/CMS serverləri dəyişməyib. Bu təhvil production CMS, full offline publish və release gate keçməsi iddiası deyil.
