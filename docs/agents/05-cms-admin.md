# Agent 5 — müstəqil CMS interfeysi təhvili

updatedAt: 2026-10-17; owner: Agent 5; scope: local CMS login, administrators, installation settings; sourceCommit/snapshot: [app snapshot](../../apps/cms-admin/SOURCE-SNAPSHOT.json); status: implemented/developer-verified; release NOT RUN.

## Ownership və nəticə

İstifadəçi yalnız Agent 5-in başlanmasını təsdiqləyib. Yalnız `apps/cms-admin/**` və bu handoff yaradılıb/dəyişib. Başqa agent, chat və subagent başladılmayıb. Kök status sənədləri koordinatorundur. Backend, platforma tətbiqləri, `packages/ui`, root lock və platformanın4100/5173 preview/access faylı dəyişdirilməyib. Git init/commit edilməyib; dəqiq source snapshot app sənədidir.

Müstəqil React/Vite/Tailwind/TypeScript UI işləyir: local cookie signin/signout, GETme restoration, private expiry cleanup, actual installation metadata, opaque cursor admin list, create(name/email/password), detail/name edit, activate/deactivate confirmation, server-lastactive409, ETag412/428 dirty-safe conflict, settings name/az-ru-en controls, unsaved navigation/reload guard. Current account disable private sessiyanı bağlayır. Email/password editing, role selector, SSO/project switch, content/media/builder/module activation idarəsi yoxdur. Dashboard actual metadata/navigation göstərir, fake statistika yoxdur.

UI AZ, isti ağ/navy/teal `idarə.` design family, local installation name ilə müstəqil kimlik, system font/local assets, responsive390 mobile, native keyboard/labels/focus/dialog forms. Date `dd.MM.yyyy`/AsiaBaku-dur. Runtime yalnız eyni origin local API-yədir; mərkəzi import/HTTP/CDN yoxdur. API/schema dəyişməyib; app-local adapter public shared SDK deyil.

## Müqavilə və qərarlar

Authoritative API `apps/cms-api/README.md`, controller/schema/domain source ilə oxunub. [UI README](../../apps/cms-admin/README.md) dəqiq DTO/ETag/error/route xəritəsidir. Cookie include və JSON sorğularına browser explicit Origin verir; API allowlist qalır. Vite5273 `/api`→127.0.0.1:4200 proxy changeOrigin=false. Server son aktiv admini qoruyur; UI precheck authority deyil. 412/428 ayrı latest fetch edir, inputu səssiz overwrite etmir. Success dirty-ref clear navigation-dan əvvəl çağırılır. Şifrələr browser storage/log/cache-ə yazılmır; yeni hesab şifrəsi submit-də dərhal təmizlənir.

Native dialog yalnız showModal ilə açılır, Escape/cancel/focus default cancel-dadır. Mobile table scroll container relative-positioned olduğundan hidden semantic heading səhifəni genişləndirmir. Bu düzəliş coordinator actual browser ölçüsü ilə təsdiqlənib.

## Sübut və versiyalar

Windows; Node24.15.0/npm11.12.1; React19.3.1/Router7.18.4/Vite8.3.4/TypeScript7.0.2/Tailwind4.3.3/Vitest5.0.5.15directexact dependencies,187locked,116installed; license inventory+notice/license hashes və lock/source SHA-256 app-localdır. Own private UNLICENSED; runtime MIT; compiler Apache-2.0; free commercial-compatible transitive notices/MPL devtool distribution obligations THIRD-PARTY-dədir. Optional non-Windows package license files installed olmadığından yalnız lock declaration əsasında qeyd olunub. Sandbox uncached network/subprocess məhdudiyyəti exact install/build/test üçün escalated icra ilə həll edilib; global npm konfiqurasiyası dəyişməyib.

| Yoxlama | Status / sübut |
|---|---|
| Typecheck/build | PASS — final build TypeScript+27module Vite SPA; ReactRouter use-client directive warning, RSC yoxdur |
| Unit/component/resource suite | PASS —24/24,3files;18:07:30 AsiaBaku,11.37s; app `src/*.test.*` |
| Actual HTTP proxy integration | PASS — `test-support/integration.mjs`, actual Vite→Nest/Fastify→BetterAuth→Drizzle→PGlite; cookie/me/settings412/428/lastactive409/create/duplicate/status/cursor/logout |
| Parent CUA desktop/two-tabs | PASS — login/logout/reload, stale tab401 unmount, lastactive409, admincreate/edit/deactivate, settings/name-sidebar update, dirty cancel, two-tab412/adopt/save/guard cleanup |
| Parent CUA mobile390×844 | PASS after containment fix; scrollWidth390, internal table horizontal scroll, settings/menu/CTA. Root `.cache/screenshots/cms-admin-mobile.png` |
| Desktop screenshot | Root `.cache/screenshots/cms-admin-desktop.png`, disposable fixture only |
| License check | PASS —187locked,15exactdirect,0unknown/review declarations |
| Npm advisory audit | NOT RUN |
| Agent10 independent QA/axe/performance | NOT RUN |
| Production PostgreSQL/HTTPS/reverseproxy/backuprestore/two deployments | NOT RUN |
| Bridge/full content edit/publish/media/builder/full offline gate | NOT IMPLEMENTED / NOT RUN |

Initial component16/18 failure accessible-name expectations corrected;18/18 passed, expanded24/24 final suite passed. Intermediate new-test syntax error fixed before final24 run. Initial mobile overflow FAIL semantic hidden table heading positioned against viewport; relative scroll container fix retested PASS. Final24 suite source differs only in final positioning CSS, covered by CUA retest and final build. Developer PASS independent QA/release gate deyil. [Frontend konteksti](../../apps/cms-admin/FRONTEND-CONTEXT.md) detallı nəticə/riski saxlayır.

## Data, migration və rollback

UI schema migration yaratmır. POST/PATCH mövcud audited API vasitəsilə actual local məlumatı dəyişir. Rollback əvvəlki uyğun UI static artefaktını qaytarır; məlumat mutationlarını geri almır. API/admin deactivate sessiyaları invalid edir, reenable köhnə cookie-ni diriltmir. UI secret tələb etmir; API DATABASE_URL/AUTH_SECRET və bootstrap credentials təhlükəsiz environment/secret manager ilə backend-də qalır, sənəddə dəyər yoxdur.

Test harness yeni in-memory PGlite DB/random secret/random local password yaradır. Production DB, existing platform account və credential istifadə etmir. Test access yalnız ignored `apps/cms-admin/.cache/test-access.json`-dır. SIGINT/SIGTERM access faylını silir və ephemeral engine-i bağlayır; forcekill sonrası operator ignored faylı silməlidir. Coordinator üçün preview4200/5273 açıq saxlanıb. UI və backend test serverlərinə yalnız öz sessiya ID-ləri ilə nəzarət edilir; platforma serverlərinə toxunulmur.

## Növbəti təhlükəsiz addım

Koordinator root capability statusunu və snapshot referensini yeniləyə bilər. Agent10 ayrıca authorized müstəqil browser/realPG/HTTPS gate-ləri aparmalıdır. Agent4 gələcək content/recovery/SSO contracts açdıqdan sonra ayrıca UI scope tələb olunur; descriptor registry hazır content capability kimi təqdim edilməyib. Agent9 deployment/proxy/secrets/backuprestore ayrıca authorized işidir. Bu təhvil tam production CMS və ya full offline publish qəbulunu iddia etmir.

Final app source snapshot: `0a1af3d0ad44c4ccad142fc628f6efbd1f23df1958a59154b6a48b3fa25b8a89`, 23 source/config/test/doc/inventory files. Snapshot excludes itself, node_modules, dist, .cache and secret environment files. Handoff is outside app snapshot; root documents remain coordinator-owned.
