# Vahid platforma API-si

Agent 2-nin ilk implementasiya paketi. Müstəqil npm tətbiqidir; workspace kökü və ortaq paketlər dəyişdirilməyib. Frontend, CMS runtime, bridge/SSO, maliyyə/support CRUD və deployment bu paketdə yoxdur.

## İşə salmaq

Tələblər: Node.js 24+, npm və ayrıca PostgreSQL serveri. Son yoxlanmış mühit: Node 24.15.0 / npm 11.12.1 / Windows. Docker daemon bu sessiyada işləmədiyi üçün ayrıca PostgreSQL serverinə qarşı runtime gate **NOT RUN**-dır. PGlite yalnız test asılılığıdır, production persistence əvəzi deyil.

Bu qovluqda:

```powershell
npm ci --ignore-scripts
Copy-Item .env.example .env
```

`.env` faylında öz baza bağlantını, ən azı 32 simvolluq təsadüfi `AUTH_SECRET` və explicit origin-ləri təyin et. Real dəyərləri commit etmə. Production origin-ləri HTTPS olmalıdır. Başqa layihə CMS-i ilə secret/cookie paylaşılmır.

```powershell
npm run build
npm run migrate
npm run bootstrap
npm start
```

Bootstrap-dan əvvəl `BOOTSTRAP_NAME`, `BOOTSTRAP_EMAIL`, `BOOTSTRAP_PASSWORD` proses mühitinə təhlükəsiz mexanizmlə verilməlidir. Şifrəni komanda arqumentinə və ya shell tarixçəsinə literal yazma. Şifrə 12–128 simvol olmalıdır. Nümunə/production hesab seed-i yoxdur. Bootstrap yalnız boş, initialized olmayan bazada işləyir; kilid və unikal owner indeksi paralel iki sahibin yaranmasına mane olur. Təkrar bootstrap mövcud hesabı dəyişmir. CLI bitəndə shell-də saxladığın bootstrap dəyişənlərini sil.

Default ünvan `http://localhost:4100`, prefiks `/api/v1`. Bu təhvildə daimi server başladılmayıb.

## API xəritəsi

| Endpoint | Giriş və nəticə |
|---|---|
| `GET /health/live`, `GET /health/ready` | Liveness və migration/baza readiness |
| `POST /auth/sign-in/email` | `{email,password,rememberMe?}`; HTTP-only sessiya cookie-si; token body-də verilmir |
| `POST /auth/sign-out` | `{}`; server sessiyasını ləğv edir |
| `GET /auth/get-session`, `GET /me` | Cari aktiv hesabın id/rolu; session token verilmir |
| `GET/POST /customers`, `GET/PATCH /customers/:id` | Yalnız superadmin |
| `GET/POST /projects`, `GET/PATCH /projects/:id` | Yalnız superadmin |
| `POST /customers/:id/users` | `{name,email,password,projectIds}`; yalnız customer hesabı yaradır |
| `GET/PATCH /users/:id` | GET təhlükəsiz hesab DTO-su; PATCH yalnız `{active}`; owner qorunur |
| `GET/PATCH /customers/:customerId/memberships/:userId` | PATCH `{active,projectIds}`; təyinatlar tam əvəz edilir, sessiyalar revoke edilir |
| `GET /customer/projects`, `GET /customer/projects/:id` | Yalnız icazəli layihələrin allowlist DTO-su |

Public qeydiyyat və Better Auth-un digər route-ları bağlıdır. Müştəri yaratmaq öz-özünə hesab yaratmır. Layihələri yarat, sonra istifadəçiyə explicit `projectIds` təyin et. Hazırkı istifadəçi yaratma əməliyyatı yeni hesab + bir müştəri membership-i üçündür; mövcud hesabı ikinci müştəriyə bağlama UI/API-si bu mərhələdə yoxdur.

### Input nümunələri

```json
{"displayName":"Müştəri adı","contacts":{"email":"contact@example.test"},"cooperationStatus":"active"}
```

```json
{"customerId":"CUSTOMER_UUID","name":"Layihə adı","publicUrl":"https://site.example.test","cmsUrl":"https://cms.example.test","projectStatus":"planned"}
```

İctimai və CMS URL-ləri HTTP(S), credentials/query/hash-siz qeydiyyat metadata-sıdır. Bunlara backend sorğu göndərmir, qeydiyyat pairing/SSO etibarı yaratmır. İstehsalat bridge-i Agent 9 explicit HTTPS origin-lərlə ayrıca həyata keçirəcək.

Yazma sorğuları `Content-Type: application/json` və icazəli `Origin` tələb edir. CLI/API aləti də `Origin` verməlidir. `PATCH` üçün son owner GET/create nəticəsindəki `ETag`-ı olduğu kimi `If-Match`-ə ver. Yoxdursa 428, köhnədirsə 412. JSON naməlum sahələri qəbul etmir. Müştəri DTO-su yalnız `id/name/publicUrl/cmsUrl/connectionSummary` qaytarır; version/customerId/status/daxili məlumatları vermir.

Siyahılar `limit=25` (max 100), `cursor` qəbul edir. Cavab `{items,page:{nextCursor,hasMore}}`-dur. Cursor actor/resurs/sıralamaya bağlı imzalanır. Müştərinin başqa layihə ID-si və naməlum ID-si eyni 404 verir. Hazırkı API üçün filtr yoxdur.

Müştəri hesabının rolu/səlahiyyəti request payload-dan qəbul edilmir. Rol dəyişdirmə API-si yoxdur. Hesab deaktivləşməsi, membership dəyişikliyi və müştərinin deaktivləşməsi əlaqəli sessiyaları silir. Hər qorunan sorğu cari hesab və membership-ləri yoxlayır. Archived layihə müştəri kataloqundan gizlənir, məlumat silinmir. `cooperationStatus=ended` layihəni və ya yerli CMS-i dayandırmır.

`connectionSummary={status:"not_configured",launchAvailable:false}` həqiqi pending vəziyyətdir. Launch route implementasiya edilməyib; CMS URL-sinə adi keçid uğurlu SSO kimi göstərilmir.

## Təhlükəsizlik və əməliyyat qeydləri

- Better Auth scrypt hash-ləri, serverdə saxlanan 8 saatlıq sessiyalar, cookie cache bağlıdır. İstifadəçi üçün local CMS identifikatoru yoxdur.
- Cookie prefix `platform`, HttpOnly, SameSite=Lax; production-da Secure. Public domain cookie-si quraşdırılmır.
- Exact origin allowlist, cross-site yazmanın rəddi, 64 KiB body limiti, 15 s request timeout, 120/dəqiqə IP limiti və auth üçün 20/dəqiqə limiti var. Better Auth-un əlavə daxili limitləri də aktivdir.
- Fastify `trustProxy=false`. Fetch adapteri `x-platform-remote-ip` header-ini peer IP ilə **əvəz edir**; istifadəçinin forwarded header-lərinə etibar edilmir. Reverse proxy arxasında çoxsaylı istifadəçiyə fərdi IP limitləri üçün Agent 9 yalnız etibarlı proxy topologiyasını konfiqurasiya etməlidir; indi proxy IP-si üzrə ortaq limit ola bilər.
- Unknown/disabled login scrypt işi görür; mesajlar eynidir. Bu, formal timing-sızma sübutu deyil. Disabled hesab üçün yeni sessiya hook-u da yoxlama aparır.
- Role/active state hər sorğuda DB-dən oxunur. Role dəyişdirən gələcək workflow sessiyaları revoke etməlidir.
- Request ID serverdə yaranır. Stack, SQL, credential və cookie cavablara/loglara yazılmır. Auditdə actor/action/resource/time və məhdud status/təyinat metadata-sı saxlanır.
- Hazırkı limiterlər proses daxilindədir; üfüqi miqyaslanma/davamlı brute-force müdafiəsi ayrıca infra işidir. MFA, şifrə bərpası e-poçtu və dəvət axını hazırlanmayıb. Bu paket production buraxılış təsdiqi deyil.

## Yoxlama

```powershell
npm run typecheck
npm test
npm run licenses
node scripts/source-snapshot.mjs
```

Testlər random test credential-ləri və `example.test` ünvanları ilə müvəqqəti, embedded PostgreSQL engine PGlite istifadə edir. Real Nest/Fastify HTTP inject, Better Auth və Drizzle adapteri işləyir; auth/repository mock-u yoxdur. Test bazası bağlanır, production seed və gizli credential artefaktı yaradılmır. Məhdud sandbox-da Vitest subprocess üçün icra icazəsi lazım ola bilər.

## Migrasiya və geri dönüş

`migrations/0001_foundation.sql` əl ilə versiyalanan SQL-in mənbəyidir; Drizzle schema query mapping-dir. Bu mərhələdə drizzle-kit generate iş axını yoxdur. Runner checksum saxlayır, transaction + migration table lock ilə DDL-ni atomik tətbiq edir. İlk dəfə migration metadata cədvəlinin paralel yaradılması üçün migration runner-i tək job kimi işə sal. İlkin SQL sadə statement-lərdən ibarətdir; funksiyalar/semicolon literal-lər əlavə edilərsə runner formatı dəyişdirilməlidir.

Bu sessiyada production bazasına migrasiya tətbiq olunmayıb. Avtomatik destructive down yoxdur. Mövcud mühitdə əvvəl backup, sonra forward migration istifadə et; geri dönüş üçün əvvəlki app versiyası və yoxlanmış baza backup-ı tələb olunur. İlk migrasiya yalnız yeni cədvəllər yaradır. Real PostgreSQL backup/bərpa və deploy testləri Agent 9/10-un işidir.

## Növbəti agentlər

- Agent 3: yuxarıdakı endpoint-lər, cookie credentials, Origin və If-Match ilə UI-ni bağla. User provisioning parolunu lokal storage/loglarda saxlama.
- Agent 9: `packages/identity-bridge` adapteri hələ yoxdur; token/session protokolu uydurulmayıb. App route-u yalnız həqiqi bridge-dən sonra əlavə et.
- Agent 1: lokal DTO/schema-ları gələcək `packages/contracts` ilə birləşdir; app-local npm təməli gələcək workspace inteqrasiyası tələb edir.
- Agent 10: developer testlərini müstəqil QA kimi qəbul etmə; ayrıca PostgreSQL, real browser cookie/CORS və deployment gates-i işə sal.

[Backend konteksti](BACKEND-CONTEXT.md), [lisenziyalar](THIRD-PARTY.md), [source snapshot](SOURCE-SNAPSHOT.json).
