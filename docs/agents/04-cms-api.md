# Agent 4 — müstəqil CMS backend A1 təhvili

updatedAt:2026-10-17 (Asia/Baku); owner:Agent4; scope:local auth/installation/admin/registry foundation; sourceCommit/snapshot:`b0a900403b788f02bea5728b515566120944b62e9e8ddf9af9e58383fffdf3f9`; status:implemented/developer-verified,production/independent-QA-NOT-RUN.

## Ownership və nəticə

İstifadəçinin başlatdığı ilk CMS backend paketi `apps/cms-api/**` və bu handoff daxilində tamamlandı. Başqa agent başladılmadı. Platforma backend/admin tətbiqləri, ortaq packages, root konfiqurasiya və `.test-access.json` dəyişdirilmədi; mövcud 4100/5173 preview serverləri dayandırılmadı. Daimi CMS serveri və real production hesabı yaradılmadı. Git init/commit yoxdur.

NestJS+Fastify, Better Auth, PostgreSQL+Drizzle, Zod ilə app-local npm tətbiqidir. Platformanın source/config/account/session bazasını import etmir. Framework-siz domain → application use case/repository port → HTTP/DB adapter sərhədi var. Kod xəritəsi [backend konteksti](../../apps/cms-api/BACKEND-CONTEXT.md), Agent5 üçün endpoint/input/cookie/ETag xəritəsi [README](../../apps/cms-api/README.md), exact pin/lisenziyalar [THIRD-PARTY](../../apps/cms-api/THIRD-PARTY.md)-dədir. Nest və security skill-ləri tətbiq edilib; JWT nümunəsi Better Auth-u əvəz etməyib.

İşləyən capability-lər:

- Strict config, local liveness/readiness, CORS/Origin CSRF, body/request/rate limits, server request ID və safe JSON errors.
- Local email/password login/logout/session və `/me`; public signup/profile/role/account mutation bağlı route allowlist. Yerli rolu `admin`dir, cari active/role/authEpoch hər request-də DB-dən yoxlanır.
- Atomic CLI bootstrap: server-generated stable installation UUID + ilk operator local admin + core module state/audit, singleton lock/DB constraints; təkrar/paralel init mövcud quraşdırmanı dəyişmir.
- Default AZ/site settings, optional opaque central catalog metadata, immutable ID/package-derived coreVersion; settings PATCH ETag/If-Match.
- Admin create/list/detail/name+active update, normalized unique email, Better Auth scrypt hash; son active admin invariantı eyni DB lock/transaction daxilindədir. Disable bütün sessions silir, epoch artırır; re-enable köhnə cookie-ni diriltmir.
- Trusted TS type/module descriptor registry, semantic version interval/dependency/cycle/duplicate validation, deep freeze. Installed/grant/activation üçün ayrı persisted tables.
- Manual checksum migration, transactional limited audit, single-owner shutdown, startup failure pool cleanup, safe CLI output, app-local license/source manifests.

Yalnız foundation/spec olan hissələr:

- `cms.page` v1 title/body localized **descriptor-only**-dir, entry runtime deyil. `/content-types` bunu açıq bildirir.
- `cms.core` required core-dur: installed/active=true, grantRequired=false, granted=false. Optional modul grant/activation işi deyil. Module SDK shared package deyil, app-local typed interface-dir.
- Grant acceptance/signature verification, optional activation/deactivation/install APIs yoxdur; activation route404-dür. Remote ZIP/JS/upload icrası yoxdur.
- Kontent CRUD/revisions/publish/media/leads/renderer/builder/outbox dispatcher, CMS UI, Cityline tipləri, bridge/SSO/pairing, deployment yoxdur. Mərkəzsiz **tam edit/publish/site** qapısının keçməsi iddia edilmir. Əməkdaşlıq statusu və kommersiya məlumatı yerli auth-a şərt deyil və API/schema-da yoxdur.

## Snapshot və mühit

[SOURCE-SNAPSHOT.json](../../apps/cms-api/SOURCE-SNAPSHOT.json)31faylın SHA256-sını saxlayır: source,test,migration,scripts,manifest/lock/config və app-local README/context/third-party/license inventory. Secret `.env`, installed dependencies, cache, dist və bu handoff snapshot-a daxil deyil. Final source hash: `b0a900403b788f02bea5728b515566120944b62e9e8ddf9af9e58383fffdf3f9`. Testdən sonra yalnız sənəd/inventory/snapshot məzmunu tamamlandı; runtime source son suite ilə eynidir.

Mühit:Windows, Node24.15.0, npm11.12.1. Nest12.1.3, Fastify5.12.5, BetterAuth1.7.10, Drizzle0.45.4, pg8.23.1, Zod4.6.7, TypeScript7.0.2, Vitest5.0.5, PGlite0.5.10. App private UNLICENSED;19direct dependency exact pin-i installed metadata ilə tutuşdurulub.228locked package SPDX inventory,0unknown/review-required declaration. MIT/Apache və dev/test MPL-2.0 distribution öhdəlikləri THIRD-PARTY-də qeyd edilib; Drizzle exact-version upstream license də yoxlanıb.

## Yoxlama nəticələri

| Yoxlama | Nəticə və sübut |
|---|---|
| Exact pinned npm install | PASS: app-local cache,159installedpackages; platform app dependency-ləri dəyişməyib |
| `npm run typecheck` | PASS: final source, TypeScript7.0.2 |
| `npm run build` | PASS: final `npm test` scriptinin hissəsi |
| `npm test` | PASS:1suite,28/28test;2026-10-17 17:48:02 Asia/Baku;13.58s;[test source](../../apps/cms-api/test/cms.test.ts) |
| Migrate twice/checksum tamper | PASS: actual Drizzle/PGlite DDL və metadata, tamper reject+ready503 |
| Atomic bootstrap repeat/race | PASS:1installation/1firstadmin, overwrite yoxdur |
| Auth/admin/settings/registry | PASS: actual Nest/Fastify inject→BetterAuth→Drizzle→PGlite; auth/repository mock yoxdur |
| İki CMS DB/auth isolation | PASS: iki ayrı PGlite engine+random secrets; same email locally mümkündür, cookie cross-instance401, forged installation switching rədd |
| Remote unavailable local independence | PASS(A1only): app yaranması/bootstrap/login/admin/settings/registry boyunca global fetch reject;0remote call. Content/publish gate deyil |
| `npm run licenses` | PASS:228lockedpackages,19installeddirectpins+LICENSE/NOTICE hashes,0unknown/review |
| Source snapshot generation | PASS:31fayl, yuxarıdakı hash |
| Npm advisory/security audit | NOT RUN: install `--no-audit`; lisenziya yoxlaması vulnerability audit deyil |
| Production PostgreSQL/node-postgres transport/multi-process concurrency | NOT RUN: ayrıca PostgreSQL environment bu paketdə hazırlanmayıb |
| Real HTTPS browser cookie/CORS/proxy | NOT RUN |
| İki real CMS deployment, media/assets/site isolation, backup/restore | NOT RUN |
| Bridge/pairing və G2 complete offline edit/publish/site | NOT RUN/NOT IMPLEMENTED |
| Agent10 müstəqil QA/release gate | NOT RUN |

Testlərin əsas ssenariləri: config/secret/prodHTTPreject; auth minimalDTO; login wrong/unknown/disabled cost path; signup/role/profiledeny; Originmissing/bad/crosssite; body/malformedJSON; header-spoofratebypass; migrations checksum/readiness; bootstrap race; lastactive concurrent disable; disable/re-enable/epoch/forged/expired/logoutsessions; pagination scope/strictquery; ETag conflict/unknown fields/invalid IDs; registry duplicate/typecollision/fieldmetadata/cycle/version incompatibility; activation404; no centralfetch və secretlessaudit. Database schema unavailable olduqda ready503, live200 yoxlanıb.

İlkin `npm run typecheck` dependency install tamamlanmamış `.bin/tsc` yoxluğu ilə FAIL oldu. Direct compiler cəhdi yarımçıq Drizzle extraction zamanı declaration xətaları verdi; install bitəndən sonra final typecheckPASS oldu. İlk tam suite27/27PASS idi, duplicate Fastify error handler warning təmizləndi və əlavə database readiness testi ilə final28/28PASS oldu. İcra edilməmiş yoxlamalara PASS yazılmayıb. PGlite embedded PostgreSQL-dir; production PG transport və process concurrency yoxlaması deyil.

## Konfiqurasiya, məlumat və geri dönüş

DefaultAPI4200/UIallowlistnümunə5273; cookieprefixcms. Hər instance üçün ayrı `DATABASE_URL`, `AUTH_SECRET`, hostname/local accounts/media/assets/site tələb olunur. Eyni hostname-də cookie portla ayrılmır: fərqli `CMS_COOKIE_PREFIX=cms-*` verilməlidir. Host-only cookie/domainshareoff, HTTPSdəSecure, HttpOnly, SameSiteLax; platformprefixplatformdan ayrıdır. Cross-site UI deployment bu siyasətlə öz-özünə işlək hesab edilmir.

Fastify trustProxy=false. Auth URL configured origin-dən qurulur; client Host/forwarded header authority deyil, `x-cms-remote-ip` peerIP ilə overwrite olunur. Distributed limiter/proxy topologiyası Agent9 scope-udur. Optional `X-Installation-Id` local ID ilə uyğun deyilsə409; heç bir header/body database seçmir.

İlkin `0001_foundation.sql` yalnız yeni `cms_*` cədvəllər yaradır. Production migration tətbiq olunmayıb. İlk migration metadata table yaratmaq üçün bir runner job istifadə edilməlidir; bootstrap race ayrıca təhlükəsizdir/testlidir. Down/destructive rollback yoxdur; deploy-dan əvvəl backup və staging migration, geri dönüşdə uyğun app+verified DB backuprestore tələb olunur. Test bazaları yaddaşda müvəqqəti engine-dədir və test sonunda bağlanır. Recoveryemail/MFA/production backup proseduru hazır deyil.

Secrets environment/secret manager ilə verilir: `AUTH_SECRET`, `DATABASE_URL`, operatorbootstrapüçün `BOOTSTRAP_NAME/EMAIL/PASSWORD/SITE_NAME`; optionalcatalogref. Dəyərlər `.env.example`-də placeholder-dır, log/snapshot/doc-a çıxmır. Real productionuser/passwordseed yaradılmayıb. Operator bootstrap şifrəsini commandargument/history-yə yazmamalı, proses/shell mühitini təmizləməlidir.

## Növbəti handoff

- **Agent5:** README API map-i ilə local login/admin/settings/registry UI qura bilər. Cookiecredentials, explicitOrigin, If-Match, errorcode və pagination qaydalarını saxla; browserstorage-də credential saxlama. Entry/media/publish formunu hazır API kimi göstərmə. Agent5 bu paketdə başladılmayıb.
- **Agent1/koordinator:** root capability statusu və future shared executable contracts/SDK koordinasiyası. Bu app-local TypeScript interfeysləri ortaq public SDK təhvili deyil.
- **Agent9:** ayrıca icazəli A2 bridge spike, provenance migration, explicit HTTPS/proxy/secret provisioning, real PG deploy və backuprestore. Özəl SSO protokolu bu paketdə uydurulmayıb.
- **Agent10:** developer testlərindən müstəqil productionPG/realbrowser/twohost/offlinefullCMS/restore gates. Developer PASS buraxılış təsdiqi deyil.

A1 burada bağlanır. A2 bridge gate-dən və ayrıca scope-dan əvvəl content/media/publish, MFA/recoveryemail, distributedrate store, modulegrantconsumer, optionalmodulelifecycle kimi əlavə işlərə avtomatik keçilmir.
