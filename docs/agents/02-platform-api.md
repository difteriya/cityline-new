# Agent 2 — platforma backend təhvili

Tarix: 2026-10-17, Asia/Baku. Scope: istifadəçinin ayrıca başlatdığı backend təməli, superadmin/customer auth, müştərilər, layihələr və explicit membership-lər. Digər agent başlanmayıb. Frontend, yerli CMS, bridge/SSO, maliyyə/support CRUD və deployment implementasiya edilməyib.

## Nəticə və ownership

`apps/platform-api/**` daxilində müstəqil npm tətbiqi hazırlanıb; root workspace/lockfile və `packages/*` dəyişdirilməyib. NestJS+Fastify, Better Auth, PostgreSQL/Drizzle və Zod istifadə edilir. Layer: framework-siz domain → use case/repository portu → HTTP/DB adapterləri. Ətraflı [README](../../apps/platform-api/README.md), [backend konteksti](../../apps/platform-api/BACKEND-CONTEXT.md), [asılılıq/lisenziya inventarı](../../apps/platform-api/THIRD-PARTY.md).

İşlək capability-lər:

- Validation-lı config, health/readiness, exact origin CORS/CSRF, request ID və safe error envelope.
- Better Auth email/password login/logout, HttpOnly session cookie, DB-də cari active/role yoxlaması. Public signup və role/profile mutation route-ları bağlıdır.
- Out-of-band owner bootstrap: boş baza qaydası, singleton row-lock və partial unique owner index. Demo hesab yoxdur.
- Superadmin customer/project create/list/detail/update, archive/deactivate semantics, ETag/If-Match.
- Customer hesabı yaratma, explicit project assignment, membership dəyişdirmə və sessiya revoke.
- Customer allowlist DTO: id/name/publicUrl/cmsUrl/connectionSummary; maliyyə/internal payload yoxdur. Scope server DB query-də tətbiq edilir.
- Transactional mutation audit, manuel SQL migrasiya, checksum və source snapshot.

`connectionSummary` launch-ı açıq şəkildə unavailable göstərir. `/launch/start` implementasiya olunmayıb; heç bir uğurlu SSO iddiası yoxdur. Cooperation `ended` yerli CMS-i bloklamır və xarici serverə suspend çağırışı göndərmir.

## Yoxlama sübutu

Git initialize/commit edilməyib. App source snapshot: `fba22b885db20114e12f85811481700d3e9015e16b310e8bb1c4b2ef5da84ac6`, 25 source/config/test/script faylı. [Hash manifesti](../../apps/platform-api/SOURCE-SNAPSHOT.json). Bu hash docs və build artefaktlarını əhatə etmir; app source-u təkrarlanabilən şəkildə müəyyən edir.

Mühit: Windows, Node 24.15.0, npm 11.12.1. Dəqiq dependency pin-ləri app `package.json`/lockfile və THIRD-PARTY sənədindədir. Nest 12.1.3, Fastify 5.12.5, Better Auth 1.7.10, Drizzle 0.45.4, pg 8.23.1, PGlite 0.5.10, TypeScript 7.0.2, Vitest 5.0.5. Yalnız pulsuz komponentlər; 228 lockfile package lisenziya deklarasiyası yoxlanıb. MPL-2.0 dev/test transitive paketləri üçün paylama qeydləri sənəddə göstərilib. Öz private paketimiz `UNLICENSED`-dır.

| Yoxlama | Nəticə |
|---|---|
| `npm run typecheck` | PASS |
| `npm run build` | PASS, test scriptinin bir hissəsi |
| `npm test` | PASS: son source snapshot-u üzrə 1 suite, 28/28 developer integration testi; yekun run müddəti 12.99 s |
| `npm run licenses` | PASS: 228 locked packages, 0 unknown/review-needed declared license |
| npm paket quraşdırma audit-i | PASS: 0 reported vulnerability; formal security audit deyil |
| Ayrı PostgreSQL serveri / node-postgres transport | NOT RUN: Docker daemon unavailable, ayrıca PG serveri yoxdur |
| Real brauzer HTTPS cookie/CORS davranışı | NOT RUN |
| Mərkəz dayananda ayrıca CMS-in edit/publish etməsi | NOT RUN: CMS/bridge hələ yoxdur |
| Agent 10 müstəqil QA | NOT RUN: istifadəçi bu agenti başlatmayıb |

Testlər real Nest/Fastify HTTP inject, Better Auth, Drizzle və PGlite embedded PostgreSQL engine üzərindədir; JSON/in-memory repository mock-u deyil. PGlite testi production PostgreSQL deploy testi kimi qəbul edilmir. Testdə Fəridə və dörd layihə, ikinci QA customer, tenant read/write/ref ayrılması, public signup/privilege escalation denial, login/logout/expired session, account/membership/customer revoke, ETag və competing edit, duplicate URL, composite DB FK, pagination, invalid config/body, readiness failure, secretless audit, rate-limit və bootstrap race yoxlanıb. İstifadəçinin saxta peer-IP/forwarded header-ləri rate-limit testinə daxil edilib.

Sandbox-da ilk Vitest işə salınması child process `EPERM` verdi; icazəli eskalasiya ilə real testlər icra edildi. İlk inteqrasiya run-larında migration multi-statement və auth rate-limit peer-IP ötürülməsi problemləri tapılıb düzəldildi. Keçməyən ilkin run-lar final PASS kimi təqdim olunmur.

## Məlumat təsiri və geri dönüş

Production baza/hesab yaradılmayıb. Test məlumatları müvəqqəti PGlite-dədir və test sonunda bağlanır. SQL migrasiyası yeni platforma cədvəllərini yaradır. Destructive down və hard-delete yoxdur. Tətbiqdən əvvəl backup, geri dönüş üçün uyğun əvvəlki release+backup tələb edilir; bərpa/deploy gate-i Agent 9/10-a qalır. Bootstrap password yalnız proses mühitindən alınır, log/artefakt/seed-ə yazılmır.

## Handoff və qalan işlər

- **Agent 1:** app-local DTO-ları executable ortaq contracts ilə birləşdirmək, npm app-i gələcək workspace-ə inteqrasiya etmək. Root status sənədlərinin yenilənməsi koordinatora bildirilib.
- **Agent 3:** README API xəritəsindən istifadə et; credentials cookie, Origin, If-Match, pagination və strict customer DTO sərhədini qoru. Login cavabında bearer token gözləmə.
- **Agent 9:** qorunan identity-bridge adapteri yoxdur. Explicit pairing/HTTPS/proxy topologiyası, real server/node-postgres, secret provisioning və backup/bərpa ayrıca hazırlanmalıdır. `trustProxy=false` səbəbindən proxy arxasında peer-IP limitləri ortaq ola bilər; istifadəçi forwarded header-lərinə kor-koranə etibar etmə.
- **Agent 10:** developer testlərini ayrıca QA əvəzçisi sayma. PostgreSQL transport/concurrency, brauzer cookie/CORS, deployment və CMS müstəqillik gate-lərini ayrıca icra et.
- **Backlog:** MFA/recovery mail/invitation, mövcud hesabın ikinci customer-ə membership yaradılması, audited project transfer, paylanmış rate-limit və kommersiya CRUD. Hazır scope-a daxil edilməyib.

Default server portu 4100-dür; bu təhvil üçün daimi server işə salınmayıb. API-nin mövcud olması platformanın bütün G1/G2/buraxılış qapılarının keçməsi demək deyil.
