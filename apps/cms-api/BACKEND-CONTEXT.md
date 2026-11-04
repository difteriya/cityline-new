# Agent 4 — CMS backend A1 konteksti

2026-10-17 yeniləməsi: CMS content/draft/revision/publish API-si, canlı builder inteqrasiyası və 20 yeni standart widget hazırdır. Cari composition, başlatma və test sübutları üçün [CMS inteqrasiya sənədini](../../docs/agents/07-cms-integration.md) oxuyun. Aşağıdakı A1/Agent 6 qeydləri əvvəlki təhvil sərhədini göstərir.


updatedAt:2026-10-17; owner:Agent4; scope:local CMS A1; sourceCommit/snapshot:[SOURCE-SNAPSHOT.json](SOURCE-SNAPSHOT.json); status:implemented,developer-verified,release-NOT-RUN.

Bu fayl davam edən agent üçün source xəritəsidir; root müqavilələr və faktiki kod/testlə birlikdə oxunmalıdır. App müstəqil npm package-dir, başqa app/ortaq package import etmir. Source yalnız `apps/cms-api/**`, handoff yalnız `docs/agents/04-cms-api.md` daxilindədir. Root, platform app-ları, `.test-access.json`, media/production data dəyişdirilməyib.

## İşləyən capability

Local Better Auth email/password sign-in/out/session, current admin, atomic first installation+admin CLI, settings ETag, local admin create/list/read/name+active update, last-active recovery admin qoruması, installed/grant/activation ayrı registry storage foundation, immutable code-first type/module descriptors, local health/live+ready.

Kontent CRUD/revision/publish/media/leads/outbox dispatch, UI, Cityline tipləri, module grant consumer/activation, bridge/SSO/pairing və deployment **implementasiya edilməyib**. `cms.page` descriptor-only-dir. Platform cooperation statusu və kommersiya payload-u schema/API-də yoxdur. Central online dependency yoxdur.

## Qat xəritəsi

- `src/domain/model.ts`, `ports.ts`, `registry.ts`: framework/ORM/HTTP-dən asılı olmayan data/invariant/port/manifest qaydaları.
- `src/application/cms.ts`: use case authorization və DTO kompozisiyası, repository portundan asılıdır.
- `src/database/schema.ts`, `repository.ts`: local Drizzle persistence, transaction, admin/installation state lock, audit, Better Auth hash ilə operator provisioning.
- `src/database/migrate.ts`, `migrations/0001_foundation.sql`: transaction/checksum manual SQL migration.
- `src/auth/auth.ts`: Better Auth Drizzle adapteri, host-only cookie, local epoch, fresh session-create state yoxlaması.
- `src/http/*`: Zod validation, controller, guard/filter, actor-bound signed pagination.
- `src/registry.ts`: trusted core manifest və package-derived core version. SDK version app-local0.1.0 descriptor compatibility-dir; shared SDK deyil.
- `src/app.ts`: Nest/Fastify composition, CSRF Origin/CORS/limits, deliberate auth allowlist, local readiness.
- `src/main.ts`, `cli.ts`: single-owner graceful shutdown, local migrate/bootstrap, safe error output.
- `test/cms.test.ts`: real HTTP/Better Auth/Drizzle/two PGlite developer integration.

## Saxlanmalı invariantlar

1. Bir process bir local database/installation. Header/body ID database seçmir; mismatched optional header409, body unknown ID422.
2. Platform user ID/role/password/session/secret burada qəbul edilmir. Optional central catalog ref sadəcə metadata-dır, trust deyil.
3. Public signup və bütün naməlum Better Auth route-ları closed allowlist-dir. Yeni kitabxana route-u avtomatik açılmır.
4. Bütün qorunan request-lər current active/role/epoch yoxlayır. Disable+re-enable epoch artırır və köhnə sessions silinir; session-create race köhnə epoch-u dirildə bilmir.
5. Bootstrap/admin mutation lock order `cms_bootstrap_state` sonra user/installation-dır; last-active count eyni transaction-dadır. Actor aktivliyi mutation lock içində təkrar yoxlanır.
6. GET yan təsirli module install/activation başlatmır. Module lifecycle və content endpoints hazır kimi göstərilmir.
7. HTTP DTO/exception/audit credential/account/token/SQL/stack qaytarmır. Operator password sadəcə create/bootstrap input-dur, default seed yoxdur.
8. ETag/If-Match settings və admin PATCH-də məcburidir. Installation identity və core version client-controlled deyil.
9. Local secret digər CMS/platform ilə paylaşılmır. Defaultcookiecms host-onlydir; eyni hostname-də instancelərə unikalCMS_COOKIE_PREFIX verilir (port cookie sərhədi deyil).
10. Domain portdan asılıdır; HTTP controller biznes qaydası daşımır. PostgreSQL constraint-lər manual SQL-dədir; schema mapping avtomatik DDL deyil.

## Developer yoxlama nəticəsi

2026-10-17, Windows, Node24.15.0/npm11.12.1, TypeScript7.0.2/Vitest5.0.5/PGlite0.5.10. Final suite **28/28PASS**,13.58s; build/typecheckPASS. License inventory228locked paket,0review. Snapshot Agent4 handoff-da qeyd edilir. `npm run typecheck`, `npm test`, `npm run licenses`, `node scripts/source-snapshot.mjs` ilə təkrar yoxla. Dependency install local cache işlədib; build/test subprocess üçün sandbox icrası tələb oluna bilər. License inventory exact pins və installed direct licenses-i tutuşdurur.

## Növbəti iş

Agent5 README API map/Origin/credentials/ETag/cursor ilə local admin UI qura bilər; content formu işlək entry API kimi bağlamasın. Agent9-in təsdiqlənmiş bridge adapteri gələnədək custom SSO yazılmır; session `source=local` yalnız hazır vəziyyəti ifadə edir. Bridge üçün ayrıca migration/provenance/qəbul sınaqları lazımdır. Agent1 gələcək shared executable contract/SDK koordinasiya edir. Agent10 production PostgreSQL, real HTTPS browser və iki deployment offline/backup/restore gate-lərini ayrıca yoxlamalıdır.

UI, mailbox recovery/MFA, distributed rate store, production proxy trust və deployment bu paketin backlog-udur. A2 bridge gate keçmədən A3 content/media/publish işinə avtomatik keçilmir. Release-ready bəyanatı yoxdur.
