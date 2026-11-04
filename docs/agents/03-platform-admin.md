# Agent 3 — platforma interfeysi təhvili

Tarix: 2026-10-17, Asia/Baku. İstifadəçi yalnız Agent 3-ün superadmin paneli, müştəri kabineti və layihə seçimini hazırlamasını təsdiqləyib. Başqa agent başladılmayıb. Backend, CMS/builder/bridge və kommersiya modulları dəyişdirilməyib.

## Ownership və nəticə

`apps/platform-admin/**` daxilində müstəqil React/Vite/TypeScript/Tailwind tətbiqi, `packages/ui/**` daxilində domain-siz komponentlər hazırlanıb. Kök workspace/lockfile qurulmayıb, git init/commit edilməyib. Agent 1/koordinator kök status sənədlərini ayrıca yeniləyir.

İşlək capability:

- Cookie əsaslı real API login/logout, `/me` ilə rol/session bərpası.
- Superadmin üçün müştəri/project cursor list, create/detail/edit.
- ETag/If-Match; 412 zamanı form inputlarının qorunması.
- Müştəri deaktivləşməsi və project arxivində təsdiq; saytın söndürülməsi iddiası yoxdur.
- Yeni customer identity provisioning, explicit layihə təyinatı, returned id-dən hesab baxışı/aktivlik dəyişməsi.
- Customer üçün yalnız allowlist layihələr; xarici CMS login linki, disabled/pending avtomatik giriş.
- URL əsaslı project dropdown, direct route, reload/back/multi-tab.
- Bütün selector məlumatlarını səhifə-səhifə tam oxuma; əsas listdə real 25-lik səhifələnmə.
- Empty/error/loading halları, AZ mətnləri, keyboard/native label/dialog, mobile menu/table-scroll.
- Guard birdən çox formanın dirty vəziyyətini ayırır. Save-success yalnız öz guard qeydini synchronous silir; yeni record detail-ə keçir, mövcud record yerində yenilənir.

## Sübut və məhdudiyyət

Mühit: Windows, Node 24.15.0, npm 11.12.1. React 19.3.1, Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5. Bütün birbaşa asılılıqlar exact pin-dir. Lisenziyalar və snapshot aşağıdakı app sənədlərindədir. Sandbox subprocess məhdudiyyətlərinə görə Vite/Vitest developer yoxlamaları escalated icra tələb edib.

| Yoxlama | Nəticə |
|---|---|
| `npm run typecheck` | PASS |
| `npm test` | PASS — 16/16 (mock-fetch komponent/adapter və tarix testləri) |
| `npm run build` | PASS — Vite SPA, router use-client directive warning-i var; RSC istifadə edilmir |
| `node test-support/integration.mjs` | PASS — real Vite proxy + Nest/Fastify/BetterAuth/Drizzle/PGlite; auth, roles, DTO, other-customer404, ETag412, missing428, logout |
| Parent/koordinator CUA developer review | PASS — owner/customer real cookie login, list/detail/PATCH, dropdown/reload, two-tabs, other-customer404, mobile390×844; aşağıdakı qeydlərə bax |
| Production PostgreSQL, HTTPS/reverse-proxy, bridge | NOT RUN / NOT IMPLEMENTED |
| Agent 10 müstəqil QA, formal axe/performance gates | NOT RUN |

CUA developer review-də save-in discard modalına düşməsi və h1-in köhnə qalması tapıldı. Mövcud edit save və creation redirect guard mexanizmi düzəldildi, h1/public/CMS link response ilə yenilənir; müştəri adı update, stale version, dirty-navigation və hər iki create redirect regressiyası testlərə əlavə edildi. Son fresh CUA retestdə yeni customer və yeni project save-i modal göstərmədən detail URL-ə keçib və doğru h1 göstərib (PASS). Parent-in screenshot artefaktları `.cache/screenshots/customer-desktop.png` və `customer-mobile.png`-dır; credential saxlanılmır. Bu Agent 10-un müstəqil QA hesabatı deyil.

## API gaps və sonrakı agentlər

- Mövcud user list API-si yoxdur; saxta directory qurulmayıb.
- Membership GET tam projectIds vermir. Gizli təyinatları silməmək üçün mövcud membership edit yoxdur; backend ayrıca iş paketində tam assignment DTO qaytarmalıdır.
- CMS və SSO yoxdur, connectionSummary pending-dir. Agent 9 launch-ı implement etdikdə ayrıca inteqrasiya tələb olunur.
- Maliyyə/support/contract API-si yoxdur; UI-də fake işlək ekran yoxdur.
- Agent 5 shared UI source komponentlərini istifadə edə bilər; CSS/token extraction ayrıca razılaşdırılmalıdır.
- Root workspace inteqrasiyası və executable contracts gələcək Agent 1 işidir.

## Məlumat təsiri və geri dönüş

Backend sxeminə migrasiya yoxdur. UI-nin create/PATCH əməliyyatları yalnız mövcud audited API-yə gedir. Test harness ayrıca müvəqqəti PGlite bazasında işləyir, production data yazmır. UI deploy geri dönüşü əvvəlki statik asset versiyasına keçiddir; API-compatible versiya saxlanılmalıdır. Production restore/deploy təsdiqi bu scope-a daxil deyil.

## Başlanğıc sənədləri

- [Panel README](../../apps/platform-admin/README.md)
- [Frontend konteksti](../../apps/platform-admin/FRONTEND-CONTEXT.md)
- [Lisenziya qeydləri](../../apps/platform-admin/THIRD-PARTY.md)
- [Dəqiq lisenziya inventarı](../../apps/platform-admin/LICENSE-INVENTORY.json)
- [Dəyişiklik snapshot-u](../../apps/platform-admin/SOURCE-SNAPSHOT.json)
- [Shared UI](../../packages/ui/README.md)

