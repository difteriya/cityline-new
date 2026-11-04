# Modul üzrə CSS — Cityline qəbul təhvili

updatedAt:2026-10-18 · owner:Cityline · status: yerli inteqrasiya PASS; production deyil.

İnsan tələbi: CMS-də modula CSS yazmaq. Generic schema, AST validation, editor, scope boundary və paketlər DifCMS sahib sessiyasında hazırlanıb. Cityline dörd frozen0.1.6 arxiv istehlak edir; sibling source import və köhnə generic surətdə patch yoxdur. Generic portable fresh acceptance ayrıca sahib sübutudur: real npm ci/build/7 test PASS, Node_modules kopyası yoxdur; docs/reports/clean-starter-0.1.6.json DifCMS-dədir. Bu sənəd Cityline developer qəbuludur.

## İşləyən axın və müqavilə

CMS → builder → modul seç → Bölmə parametrləri → Modul CSS-i. Canlı preview, CSS-i təmizlə, undo/redo, qaralama saxla və ayrıca yayımla işləyir. Wire: optional top-level Section.customCSS:string, bütün dillərə aiddir; builderSchemaVersion1/componentVersion1 saxlanır. Nümunə:

```css
:scope { background-color: #f5f5f5; }
h2 { color: #176e5e; }
@media (max-width: 640px) { :scope { padding: 12px; } }
```

:scope cari modulun content root-udur. Adi selector yalnız onun daxilinə scope edilir. Generic PageRenderer core və extension nəticəsini özü ModuleStyleBoundary ilə bükür; Builder də eyni renderer-i çağırır. Cityline Composition/cms-preview əlavə wrapper yaratmır. CSS boş olanda əlavə DOM/style yoxdur; dolu valid CSS üçün outer data-difcms-boundary + style + inner data-difcms-style yaranır. Containment və clipping daşan/fixed elementləri məhdudlaşdırır; aktiv CSS modulunun kölgə/dropdown görünüşünə təsir edə bilər.

Tam arbitrary CSS deyil: generic8KiB/100rule/300declaration AST limitləri və safe property/function/media/selector siyahısı var. @import, url() (yerli də daxil), global at-rules, custom variables, HTML/JS və selector escape rədd olunur. Şəkillər mediateka sahələrində idarə edilir. Xəta redaktorda görünür; etibarsız CSS preview-a tətbiq edilmir və API save422 ilə rədd edir. Save düyməsinin enabled olması validation bypass deyil. Generic müqavilə: DifCMS docs/CUSTOM-CSS.md.

## Paket, baza və dəyişikliklər

- vendor/difcms/0.1.6: dörd tarball SHA256 və npm SHA512 integrity release.json ilə yoxlanıb. Root dörd, public app renderer dependency/lock yenilənib. npm offline əvvəl ENOTCACHED verdi; rəsmi registry install ilə parser alındı, app offline cache-dən quraşdırıldı.0.1.5 arxivləri saxlanır.
- API49074 graceful stop, CMS88589/Next62744 dayandırıldı. Qapalı database-before-0.1.6-20261018020748 və uploads-before-0.1.6-20261018020748 backup-ları apps/cityline/.cache/module-css altında tamamlandı. Startup migrate/bootstrap/reseed yoxdur. SQL üç migration/checksum dəyişmir.
- scripts/operators/upgrade-core-0.1.5-0.1.6.mjs sahibdən götürüldü; upgrade-module-css-core.mjs explicit --upgrade, package version və installation ID guard ilə changed:true/version0.1.6/ready:true verdi.
- modules/cityline/cms-seed.ts yerli BuilderSection tipinə optional customCSS əlavə edildi. Cityline öz CSS compilerini yaratmır. test/register.mjs JSON transform-u yalnız project fixtures-ə tətbiq edir: css-tree createRequire ilə öz JSON-unu oxuyur, node_modules JSON Node loader-də qalmalıdır.
- test/module-css.test.ts real HomeBlock/TariffCards + core hero SSR, bir dəfə scope wrapper və cleared markup uyğunluğunu yoxlayır. İlk node-count sınağı CSS selector mətnini də sayırdı; div tag-ə daraldıldı. Generic bug yox idi. test/module-css-http.test.mjs unsafe/oversize save-in draft revision yaratmadan rədd edilməsini yoxlayır; test:css script-i əlavədir.

| Paket | SHA256 |
|---|---|
| page-renderer0.1.6 |84a5e70c4303ab8557bea7cf9cc76e74b8fed327fc113cf69780a81bb5f1312f|
| page-builder0.1.6 |eed124a99d79ee8a75e57326cdacdf93ebfe1e8584ddb54a7b0c4ddf312ceeed|
| cms-api0.1.6 |7b31e5d1fd4ac87ef2f36ea350da80e22a7178ad99dcd8d624d896f1fd5b94de|

| cms-admin0.1.6 |b898fe8c72d22a517f55c016d0f3f7b0d2e7a9c6878f93f722ea40580b25faaf|

Admin və tam integrity üçün vendor/difcms/0.1.6/release.json authoritative-dir; fərqli manifestlə arxiv dəyişdirilməməlidir.

## İcra edilmiş qəbul

| Yoxlama | Nəticə |
|---|---|
| Cityline unit/SSR/integration | PASS39/39 |
| Public HTTP/SEO | PASS9/9;19 inner hero, AZ/RU/EN1H1, redirects/status/meta |
| Media HTTP | PASS4/4; persistent image/video/PDF proxy və auth qorunur |
| Unsafe/oversize CSS API | PASS1 test/3 inputs;422, ETag və bütün draft JSON dəyişmir |
| TypeScript, CMS build, Next build | PASS; Next ayrı.next-build,5473 dev build-dir toxunulmadı |
| License inventory | root226 locked/157 installed/15 direct, app134/62/10; review0 |
| Mətn/qiymət auditi | PASS home draft/public exact migrated baseline + digər30 publication dəyişməz |
| Generic source sahib nəticəsi |189/189 PASS (renderer90/builder18/API45/admin36), generic desktop375/mobile clipping ayrı yoxlanıb; müstəqil Cityline QA deyil |
| Production PG/HTTPS/deploy, müstəqil QA, real CWV | NOT RUN |

Real CMS/browser: slider .cl-slider outline4px orange/inset offset-4 və h1 orange CSS → live1boundary. Clear→0, undo→1, redo→0, undo→1 PASS. Save publicCSS null saxladı, ayrıca publish publicSSR/browser CSS verdi. Public1440desktop slider800px,390mobile350px,1H1,4image və horizontal overflowfalse; header rəngi black qaldı. Heç bir qiymət dəyişdirilmədi.

Sınaq CSS UI-dən clear/save/publish edildi. Clear optional customCSS:'' saxlayır (render boş CSS ilə eynidir). Exact JSON baseline auditi üçün restore-module-css-trial.mjs --restore yalnız boş key fərqinə icazə verərək baseline payload-u ETag ilə bərpa/yayımladı; əlaqəsiz fərq və nonemptyCSS abort edir. History əlavə olundu, media/data silinmədi. Son publicDOM0boundary/1H1/4slide.

Services core hero-da preview green h1 və root background/@media PASS, sidebar rəngi dəyişmədi. @import inline error göstərdi; save cəhdi422 oldu. İki undo və reload ilə saxlanmamış sınaq ləğv edildi, public dəyişmədi.

Brauzer restart zamanı tab10 daxili xəta səhifəsinə düşdü, policy blokundan sonra insan tab8-i özü açdı; həmin tabda qəbul davam etdi. Tab10-u bağlamaq da policy ilə bloklandı; onu başqa URL/browser ilə keçmək cəhdi edilmədi. Viewport override resetdir. Sübutlar .cache/screenshots/cityline-module-css-published.png və cityline-module-css-editor.png. Full editor şəkli CSS nəzarətini və ətraf UI-ni göstərir. Screenshot clip cəhdi düzgün region vermədiyindən ayrıca control crop-u sübut sayılmır.

## Açılış gecikməsi barədə istifadəçi sualı

5473 next dev ilkGET24.1s:21.8s compile/430msproxy/1821msapplication; sonrakı HTML cavabları448/413ms. Düzgün public entries API31item80ms. İlk ölçüdə limit100 parametri422 idi, performans sübutuna daxil edilmədi; offset0 ilə200 ölçü əsasdır.

Yoxlanmış production build lokal5483 müvəqqəti serverdə ilkHTML949ms, warm96/87ms,200/49859byte. Server sonda dayandırıldı;5473 develop və CMS/API açıq saxlanır. Ölçülər eyni Windows maşınında HTML response-dur, tam vizual yüklənmə/CDN/şəkil və production host performansı deyil. Bu sual ayrıca deploy/icazə açmır.

## Kontekst və geri dönüş

Mühit Windows x64, Node24.15.0/npm11.12.1, Next16.4.2/Vite8.3.4/TypeScript7.0.2. Yerli aktiv session-lar API15180/CMS81738/Next21063 (hər yeni sessiyada portları yoxla). Root Git deposu deyil, commit/push yoxdur. apps/cityline/SOURCE-SNAPSHOT.json working-tree SHA256 manifestidir; sirlər/.cache/.data/node_modules/build snapshot-a girmir. Paket hash-ləri ayrıca vendor manifestindədir. Root/package/docs changes üçün docs/agents/11-cityline-module-css.snapshot.json SHA256 snapshot-u da saxlanılır.

Rollback: əvvəl bütün DB writer-ləri dayandır, uyğun əvvəlki0.1.5 source/paket/lock ilə qapalı DB və media backup-u birlikdə bərpa et. Tək metadata versiyasını əl ilə azaltma. CSS kontenti üçün revision restore və clear ayrı əməliyyatlardır. Production restore sınağı NOT RUN. Gələcək hosting Cityline-ın öz Plesk/Node/PostgreSQL/subdomain-indədir, ad seçilməyib; DifIntel VPS-dən müstəqildir.