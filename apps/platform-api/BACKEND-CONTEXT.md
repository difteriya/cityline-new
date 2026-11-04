# Backend konteksti — Agent 2

## Hazırkı capability

Vahid platformanın auth/customer/project təməli implementasiya edilib. Source-of-truth yalnız mərkəzi platforma bazasıdır. İctimai sayt/CMS kontenti burada saxlanmır. Təhlükəsiz keçid və CMS runtime yoxdur. Müştəriyə yalnız explicit customer+project active membership-lərinə aid layihələr verilir; kommersiya obyektləri ümumiyyətlə bu API paketində yaradılmayıb.

## Qat və fayl xəritəsi

- `src/domain/model.ts`, `ports.ts`: framework-siz actor, invariant, repository portu və serializasiya modeli.
- `src/application/platform.ts`: use case icazələri, customer DTO allowlist-i, version precondition.
- `src/database/schema.ts`, `repository.ts`: Drizzle persistence, transaction/lock və audit.
- `src/database/migrate.ts`, `migrations/0001_foundation.sql`: atomik checksum-lu SQL runner.
- `src/auth/auth.ts`: Better Auth Drizzle adapteri və cookie/session siyasəti.
- `src/http/*`: strict Zod sxemləri, Nest guard/controller/filter, scope-bound pagination.
- `src/app.ts`: Nest/Fastify bootstrap, auth Fetch adapteri, Origin/CORS/limit/health.
- `src/cli.ts`: out-of-band bootstrap və migrate. `src/main.ts`: server lifecycle.
- `test/platform.test.ts`: actual HTTP+DB developer integration sınaqları.

ORM table mapping ilə manual SQL constraints bir-birinin yerinə avtomatik generasiya olunmur. SQL-də composite FK-lər project membership-in başqa customer layihəsinə bağlanmasını ayrıca rədd edir. Owner üçün partial unique index var. Bootstrap singleton row-lock ilə qorunur.

## Vacib invariantlar

1. Yeni owner və ya role change üçün public API yoxdur; user create yalnız customer verir.
2. Membership dəyişiklikləri superadmin-only-dir, tam project assignment siyahısını əvəz edir və sessiyaları silir.
3. Müştəri deactivate platforma görünürlüğünü bağlayır. Cooperation `ended` sadəcə kommersiya statusudur.
4. Project customer binding yaradıldıqdan sonra bu paketdə dəyişmir; transfer gələcək ayrıca audited workflow-dur.
5. Update-də row-lock və versiya yoxlaması eyni transaction-dadır. Audit də həmin transaction-a daxildir.
6. Yerli CMS-i suspend edən şəbəkə çağırışı yoxdur. URL-lər metadata-dır; SSRF fetch endpoint-i yoxdur.
7. Better Auth route allowlist-i qorunmalıdır; yeni kitabxana endpoint-i avtomatik public olmur.
8. API xəta cavabları credential/body/SQL/stack daşımır. Qorunan endpoint-lərdə DB-dən cari active/role oxunur.

## Yenidən başlama

Əvvəl kök AGENTS/PROJECT və Agent 1 müqavilələrini, sonra bu faylı və README-ni oxu. `npm ci --ignore-scripts`, typecheck və developer testlərini işə sal. `SOURCE-SNAPSHOT.json` mənbə hash-lərini verir. Git initialize/commit edilməyib.

## Aydın məhdudiyyətlər

Ayrıca production PostgreSQL bağlantısı, real HTTPS browser cookie-ləri, reverse-proxy topologiyası, MFA/recovery mail, bridge, deployment/backup və müstəqil QA icra edilməyib. Maliyyə/support və kommersiya CRUD sonrakı iş paketidir. Customer yaradıb project təyin etmək işləyir; mövcud hesabı ikinci customer-ə əlavə etmək və project transfer API-si əhatədə deyil. Root workspace/executable contracts Agent 1-in gələcək işidir.
