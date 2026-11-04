# CMS frontend konteksti

2026-10-17 yeniləməsi: CMS content/draft/revision/publish API-si, canlı builder inteqrasiyası və 20 yeni standart widget hazırdır. Cari composition, başlatma və test sübutları üçün [CMS inteqrasiya sənədini](../../docs/agents/07-cms-integration.md) oxuyun. Aşağıdakı A1/Agent 6 qeydləri əvvəlki təhvil sərhədini göstərir.


updatedAt: 2026-10-17; owner: Agent 5; scope: local CMS A1 UI; sourceCommit/snapshot: [SOURCE-SNAPSHOT.json](SOURCE-SNAPSHOT.json); status: implemented/developer-verified; production release NOT RUN.

## Route və runtime sərhədi

`src/main.tsx` browser data router-i yaradır, `App` `/me` ilə local session bərpa edir. Private router yalnız local actor olduqda mount olunur. `/`, `/admins`, `/admins/new`, `/admins/:id`, `/settings` var. Login ayrıca route deyil: qorunan istənilən direct URL session yoxdursa login göstərir, uğurlu girişdən sonra həmin URL-in ekranı açılır. Yerli quraşdırma təkdir; URL/header/body başqa DB/project seçmir. Platforma account/session/import və project selector yoxdur.

App tam app-local npm/lock/cache ilə qurulub. Runtime React/ReactDOM/ReactRouter, stylesheet Tailwind-generated + local CSS-dir. Design tokens `src/style.css`: warm-white #f6f6f1, navy #18323e, teal #176e5e, pale green #e6ebe0, system Segoe UI. `idarə.` wordmark mətndir. Local installation adı sidebar/overview-da actual API-dən gəlir. Məlumat olmayan KPI, fake charts, content controls yoxdur. Shared package UI import edilməyib; ümumi dizayn ailəsi vizual uyğunlaşdırılıb. Editor/public renderer bu scope-da yoxdur.

## Sorğu və redaktə modeli

`src/api.ts` credentials include, no-store fetch, JSON, exact If-Match və machine-code AZ error adapteridir. Browser özü explicit allowed Origin göndərir. Vite development5273 eyni origin `/api` → localhost4200 proxy, changeOrigin=false; API allowlist5273 tələb edir. Header or body installation switch yoxdur. IDs opaque, local actor yalnız `/me`-dən gəlir.

GET effect-ləri AbortController ilə bağlanır; late response aborted check-dən sonra state-i overwrite etmir. No browser persistence, global auth/data cache və token saxlama yoxdur. Credential input login nəticəsindən sonra, create admin submit-dən dərhal sonra təmizlənir. HTTP-only cookie backend-in sahiblik sahəsidir. Private fetch401 event-i App authenticated actor-u unmount edir. İlk unauthenticated discovery yalandan expiry bildirişi göstərmir. Manual logout request uğurundan sonra private state unmount edir; başqa tab növbəti private request-də401 alaraq təmizlənir. Browser tab-ları arasında əlavə persistent session payload paylaşılmır.

Admin/settings redaktəsində GET ETag + PATCH If-Match. 412/428 dirty inputu saxlayır, ayrıca latest GET response ayrıca paneldə göstərilir; stale save blocked, yalnız explicit adopt-latest inputları əvəz edir. Lastactive409 server authority-si ilə AZ recovery message göstərir. Error requestId yalnız troubleshoot üçün görünür, raw backend message və credential görünmür. Success response name h1-i, settings name sidebar-ı yeniləyir.

`src/guard.tsx` hər form üçün useId və ref Set qeydiyyatı saxlayır. Blocker callback ref-in cari vəziyyətini oxuyur; successful save/creation navigation qabağı sync clear callback-i çağırır. Effect cleanup qeydiyyatı silir. Beforeunload cari dirty registry boşaldıqda çıxarılır. Checkbox sırası dirty sayılmır; value successful server normalization ilə yenilənir. Conflict adopt navigation phantom dirty yaratmır.

## Əlçatanlıq və responsive

Native labelled forms, email/password types, required/min/max, fieldset/legend, immutable read-only metadata, live status/error region, skiplink və visible focus outline var. Native dialog showModal top-layer/focus containment/Escape istifadə edir; busy mutation zamanı cancel bağlıdır. Dialog əvvəlcədən `open` ilə mount edilmir. No autofocus first credential field; confirmation default focus cancel düyməsidir. Administrator table caption və semantic th/td, horizontal scroll container istifadə edir. `.table-scroll {position:relative}` hidden heading-in viewport-a daşmasını önləyir.

Mobil760 breakpoint-də sidebar menu-ya keçir, routes menu-nu bağlayır, form grids sütunlara çevrilir. Reduced motion qaydası var; UI dekorativ animasiya tələb etmir. Dates numeric `dd.MM.yyyy`, explicit `Asia/Baku`-dur; locale long-month/M10 problemi yoxdur. AZ interface, actual RU/EN sayt dil checkbox-ları var; UI AZ olaraq qalır.

## Son yoxlama sübutu

Mühit Windows, Node24.15.0, npm11.12.1; React19.3.1, Router7.18.4, Vite8.3.4, TypeScript7.0.2, Tailwind4.3.3, Vitest5.0.5. Package/lock/source hash snapshot və exact license inventory app-local saxlanılır.

| Yoxlama | Nəticə |
|---|---|
| Final typecheck | PASS — final build-in TypeScript mərhələsi |
| `npm test` | PASS — 3files,24/24; 18:07:30 Asia/Baku,11.37s |
| Final `npm run build` | PASS — final mobile containment source; 27modules; JS339.31kB/gzip106.29kB, CSS17.15kB/gzip4.84kB |
| Real Vite→HTTP→CMS API integration | PASS — `test-support/integration.mjs`, actual Nest/Fastify/BetterAuth/Drizzle/PGlite, no auth/repo mock |
| Parent CUA developer browser verification | PASS — local login/me/reload/logout, old-tab401 private clearing, lastactive409, create/name edit/deactivate, dirty navigation cancel, 2tabs412 draft preservation/adopt/save/navigation |
| Mobile390×844 developer browser | PASS after table containment fix; document scrollWidth390, table scroll inside, settings/menu/CTA verified |
| License inventory | PASS —187locked,116installed,15directexact,0unknown/review declarations |
| Independent Agent10 QA, formal axe/Lighthouse | NOT RUN |
| Production PostgreSQL/HTTPS/reverseproxy/two actual CMS deployments | NOT RUN |
| Bridge, content/media/builder/publish/offline full CMS gate | NOT IMPLEMENTED / NOT RUN |
| Npm advisory/security audit | NOT RUN |

Component suite covers initial restoration/login errors/logout/private expiry, create failure/success/password cleanup, lastactive409, admin save h1 and dirty reset, admin412, self-disable, settings422/locale validation/412, cursor pages, keyboard label focus, late response cancellation/error retry. These use mock fetch and are not real auth evidence. Separate real HTTP script verifies cookie/GETme, settings412/428, lastactive409, duplicate/create/status, cursor and logout. PGlite is in-memory PostgreSQL engine; production network/process behavior is not covered.

Coordinator screenshots are outside app source scope: root `.cache/screenshots/cms-admin-desktop.png` and `.cache/screenshots/cms-admin-mobile.png`. They contain disposable fixture data, no credential values. CUA is coordinator developer verification, not independent QA. Initial CUA found nonmodal-dialog showModal risk (fixed before CUA modal use) and mobile hidden table heading viewport overflow (fixed with positioned scroll region); both final retested PASS. Initial component run16/18 due accessible-name expectations, corrected clean nav/checkbox labels, then18/18; expanded final24/24. One intermediate new-test parenthesis syntax failure was corrected before final typecheck/suite. Final runtime source differs from final24 suite only in the additional position-relative CSS fix, covered by actual browser retest and final build. Build emits harmless React Router `use client` module directive warnings; this SPA does not use RSC.

## Davam üçün

No known reproducible functional defect remains in this scope. Test preview API4200/UI5273 are intentionally left running for coordinator; harness uses only ephemeral DB and ignored `.cache/test-access.json`. SIGINT/SIGTERM cleans access file and DB, forcekill may leave access file for manual cleanup. UI creates/updates actual local DB only via backend contract; no migration applied by UI. UI rollback replaces static artefact, does not undo mutations. Full content, recovery/MFA, bridge, production deployment/backup and independent QA require separate authorized work.
