# Müstəqil CMS API — A1

2026-10-17 yeniləməsi: CMS content/draft/revision/publish API-si, canlı builder inteqrasiyası və 20 yeni standart widget hazırdır. Cari composition, başlatma və test sübutları üçün [CMS inteqrasiya sənədini](../../docs/agents/07-cms-integration.md) oxuyun. Aşağıdakı A1/Agent 6 qeydləri əvvəlki təhvil sərhədini göstərir.


updatedAt:2026-10-17; owner:Agent4; scope:local CMS A1; sourceCommit/snapshot:[SOURCE-SNAPSHOT.json](SOURCE-SNAPSHOT.json); status:implemented,developer-verified,release-NOT-RUN.

Bu tətbiq bir layihənin yerli CMS təməlidir. Hər process yalnız öz PostgreSQL bazasına qoşulur; platforma tətbiqi və onun source, hesab, session və konfiqurasiyasını import etmir. Yerli auth, quraşdırma, admin idarəetməsi və koddan qeydiyyat təsvirləri işləyir. Kontent, media, revision, publish, renderer, builder, lead, SMTP, outbox dispatcher, UI və bridge/SSO **implementasiya edilməyib**. Tam CMS/site müstəqillik qəbul qapısının keçməsi iddia edilmir.

## Ayrı quraşdırma

Node 24+ və ayrıca PostgreSQL tələb olunur. Bu qovluqda:

```powershell
npm ci --ignore-scripts
Copy-Item .env.example .env
npm run build
npm run migrate
npm run bootstrap
npm start
```

`.env`-də yalnız bu quraşdırmaya aid `DATABASE_URL`, ən az 32 simvolluq təsadüfi `AUTH_SECRET`, explicit `AUTH_BASE_URL` və `ALLOWED_ORIGINS` ver. Placeholder secret qəbul edilmir; production origin-ləri HTTPS olmalıdır. Heç bir central URL, lisenziya serveri, central cron/CDN/auth olmadan işə düşür. Port default **4200**, host `127.0.0.1`, API prefiksi `/api/v1`-dir. Platforma 4100/5173 serverləri dəyişdirilmir. CMS UI üçün development allowlist nümunəsi `http://localhost:5273`-dür; UI hələ yoxdur.

Bootstrap üçün operator təhlükəsiz secret mexanizmi ilə `BOOTSTRAP_NAME`, `BOOTSTRAP_EMAIL`, `BOOTSTRAP_PASSWORD`, `BOOTSTRAP_SITE_NAME` verir. Şifrəni command argument, sənəd və shell history-yə literal yazma; CLI yalnız ümumi uğur/xəta statusu çıxarır. 12–128 simvol şifrə tələb olunur. Əməliyyat bitəndə operator shell-də bootstrap dəyişənlərini təmizləməlidir. Hesab seed-i, default şifrə və real production hesabı yaradılmır.

İlk quraşdırma bir transaction-da server-generated sabit installation UUID-si, ilk yerli admin, modul state-i və audit yaradır. State row lock, singleton/unique constraints təkrar və paralel quraşdırmaya mane olur. Təkrar bootstrap heç bir mövcud hesabı və settings-i overwrite etmir. `BOOTSTRAP_CATALOG_REF` istəyə bağlı opaque local metadata-dır; platformaya sorğu və etibar yaratmır, public API onu dəyişmir. Installation ID platforma project ID-si deyil.

Hər deployment üçün **ayrı baza, DB credentials, secret, CMS hostname, yerli admin hesabları, media volume-u və admin/site asset artefaktı** ayır. Media və asset xidmətləri A1-də yoxdur; onların başqa instance ilə paylaşılmaması gələcək deploy məsuliyyətidir. Production DB runtime `pg` adapteridir; PGlite yalnız test asılılığıdır. Startup avtomatik migration/bootstrap etmir.

## Agent 5 üçün API xəritəsi

Aşağıdakı bütün yollar `/api/v1` prefiksindədir. Təsvir olunan auth və bütün metadata endpoint-ləri yerli instancedir.

| Yol | Giriş / nəticə |
|---|---|
| `GET /health/live` | Process canlıdır; DB tələb etmir |
| `GET /health/ready` | DB, migration checksum, quraşdırma, ən az bir active admin və code/installed module uyğunluğu; 503 hazır deyil |
| `POST /auth/sign-in/email` | `{email,password,rememberMe?}`; HTTP-only cookie; body yalnız user id/name/email/role |
| `POST /auth/sign-out` | `{}`; cari server session silinir |
| `GET /auth/get-session`, `GET /me` | `{user:{id,role:"admin"}}`; token/account/session hash yoxdur |
| `GET /installation`, `GET /settings` | Yerli quraşdırma və settings; `ETag` |
| `PATCH /settings` | `siteName?`, `defaultLocale?:"az"`, `enabledLocales?`, `adminLocale?:"az"`; `If-Match` məcburi |
| `GET /admins` | `limit=25` (max100), opaque signed `cursor`; `{items,page:{nextCursor,hasMore}}` |
| `POST /admins` | `{name,email,password}`; yalnız fixed local `admin`; 201 + ETag |
| `GET /admins/:id` | Allowlist local admin DTO + ETag |
| `PATCH /admins/:id` | `{name?,active?}`; If-Match; son active admin deactivate edilmir |
| `GET /content-types` | Koddan trusted schema descriptor-ləri; `runtime:"descriptor_only"`, `entriesAvailable:false` |
| `GET /modules` | Manifest + ayrı `installed`, `granted`, `grantRequired`, `active`; `activationSupported:false` |

Yalnız health endpoint-ləri auth-suzdur. Public signup və Better Auth-un digər route-ları 404-dür: profile/role/password/account-link mutation avtomatik açılmır. Password create/bootstrap-dan başqa HTTP endpoint-ə verilmir və heç bir DTO-da qaytarılmır. Şifrə bərpası, SMTP recovery və MFA hələ yoxdur; operator recovery proseduru future work-dür. Operator ilk admini etibarlı kanalla təmin etməli və backup/secret handoff saxlamalıdır.

Settings başlanğıcı `defaultLocale=az`, `enabledLocales=[az,ru,en]`, `adminLocale=az`-dır. AZ enabled olaraq qalmalıdır; təkrar/naməlum locale rədd edilir. Installation ID, core version, central binding API input-dan dəyişmir. `coreVersion` app `package.json`-dan oxunur; migration checksum ayrı DB metadata-dadır. Settings-də mətn/currency/commercial payload yoxdur.

`PATCH` son GET/create `ETag`-ını `If-Match`-ə olduğu kimi verir. Header yoxdursa 428, stale versiya 412, invalid input 422, last-admin conflict 409-dur. Mutation version yoxlaması DB transaction içində təkrarlanır. Eyni instance-də bütün active local adminlər admin idarə edə bilər. Deaktivləşmə bütün həmin user sessiyalarını silir və auth epoch artırır; re-enable əvvəlki cookie-ni diriltmir. Active/role/epoch hər qorunan sorğuda DB-dən yoxlanır. Admin dəyişiklikləri serialize olunur; transaction-da actorun hələ active olması yenidən yoxlanır.

Request/response nümunəsi (placeholder-lər real dəyərlə əvəz ediləcək):

```json
{"siteName":"Layihə adı","enabledLocales":["az","ru","en"]}
```

Yazma sorğularında `Content-Type: application/json`, explicit icazəli `Origin`, cookie üçün `credentials:"include"` ver. Credential-i localStorage/sessionStorage/log-a yazma. UI login-dən sonra `/me`-ni çağırıb öz cari vəziyyətini qursun; rol və active state browser payload-dan səlahiyyət almır. Error envelope `{error:{code,message,requestId,fieldErrors?}}`; UI machine code-u AZ mətnə çevirə bilər. Stack, SQL və secrets cavaba/loga çıxmır. Siyahı cursor-u actor/resurs/sıralama və local secret-ə bağlıdır; filtre hələ yoxdur.

`X-Installation-Id` optional müdafiə header-idir: lokal ID ilə uyuşmazsa 409 verir. Bu header və ya body identifikatoru heç vaxt database seçmir. Body-də `installationId`, `projectId`, `role` kimi allowlist xarici sahələr 422-dir. Browser CORS bu optional header-i və If-Match-i qəbul edir. Heç bir remote URL/proxy/module-upload endpoint-i yoxdur.

## Cookie, origin və şəbəkə

Cookie default prefix `cms`, host-only, HttpOnly, SameSite=Lax; HTTPS base URL-də Secure-dir. Domain paylaşılması və cookie cache bağlıdır. Platform prefix `platform` ilə toqquşmur. **Cookie port üzrə ayrılmır:** eyni hostname-də iki CMS işlədilirsə hər instance üçün unikal `CMS_COOKIE_PREFIX=cms-instance-a` / `cms-instance-b` və ayrı secret verilməlidir. Production-da ayrı hostname-lər üstün tutulur. Prefix təkbaşına auth etibarı deyil; ayrı DB və secret məcburidir. Secret reuse operator səviyyəsində qadağandır; ayrı deploymentlərdə random key-lərin unikallığını CMS uzaqdan yoxlaya bilməz.

API və UI eyni origin və ya eyni site daxilində yerləşdirilsin. CORS allowlist ayrı site cookie davranışını təmin etmir; real browser HTTPS gate ayrıca tələb olunur. Cookie siyasəti Better Auth-un [rəsmi cookie sənədi](https://better-auth.com/docs/concepts/cookies) ilə tutuşdurulub, exact1.7.10 installed source/runtime ilə test edilib.

Fastify `trustProxy=false`; heç bir forwarded header authority deyil. Auth Fetch adapteri URL-ni yalnız konfiqurasiya olunmuş base origin-dən qurur, `x-cms-remote-ip`-ni peer IP ilə əvəz edir. Production proxy trust konfiqurasiyası hələ yoxdur; Agent 9 açıq topologiya, proxy header overwrite və real şəbəkə testləri ilə ayrıca əlavə etməlidir. Hazırda proxy arxasında istifadəçilər proxy IP-sinin limitini paylaşa bilər.

64KiB body, 15s request timeout, 120/dəqiqə process IP limiti, auth route-larında 20/dəqiqə limit və Better Auth-un daxili limiti var. Limit state-i process daxilindədir; distributed/davamlı brute-force qoruması gələcək infra işidir. Unknown/disabled login üçün də scrypt işi və eyni credential failure cavabı var; formal constant-time iddiası yoxdur. Better Auth scrypt credential formatı və serverdə DB session istifadə olunur. Local session 8 saatlıq expiry və saatlıq renewal siyasətinə malikdir; bridge sessiyası/provenance yoxdur.

Request ID server tərəfindən yaranır; request body/cookie/access header logger-i bağlıdır. Audit yalnız actor/action/resource/time saxlayır. Normal shutdown-un bir lifecycle sahibi var, pool bağlanır; startup fail zamanı da pool bağlanır. Liveness content/publish işləyişi demək deyil.

## Type və modul foundation sərhədi

App-local TypeScript interfeysləri future module SDK üçün ilkin forma verir; shared `packages/module-sdk` implementasiyası deyil. Manifest `moduleId/version/license`, numeric semantic version intervalı `{min,maxExclusive}`, dependency/optionalDependency intervalı, type/field/admin metadata və migration refs saxlayır. Yalnız `major.minor.patch` versiyaları qəbul edilir; prerelease/build və arbitrary npm range parser bu ilkin reyestrdə yoxdur. Duplicate ID/type/field, uyğun olmayan interval/dependency və dependency cycle reject edilir. Trusted descriptors structured clone + deep freeze edilir. API-dən kod/schema/ZIP install edilmir.

Yeganə builtin `cms.core` məcburi nüvədir: `grantRequired:false`, `granted:false`, `active:true`, `activationMode:"required_core"`. Bu optional modul üçün avtomatik grant deyil. `cms_module_installation`, `cms_module_grant`, `cms_module_activation` ayrı cədvəllərdir; optional module provisioning, grant qəbul/imza yoxlaması, activation/deactivation consumers yoxdur. `/modules/:id/activation` 404-dür. `cms.page` yalnız v1 title/body localized schema təsviridir; entry storage/CRUD, validation-to-publish və renderer təmin etmir. Quraşdırılmış yeni modul versiyasının lifecycle-i gələcək explicit release/migration işi olmalıdır.

## Developer yoxlama və release qapıları

```powershell
npm run typecheck
npm test
npm run licenses
node scripts/source-snapshot.mjs
```

Test fixture-ləri müvəqqəti, iki ayrı PGlite PostgreSQL engine-i və random credential istifadə edir; auth/repository mock yoxdur. Real Nest/Fastify inject → Better Auth → Drizzle → SQL işləyir. App yaranmasından etibarən `fetch` tam bloklanır və remote fetch çağırış sayı sıfır yoxlanır; bootstrap/login/admin/settings/registry bu vəziyyətdə keçir. Production central server-in real şəbəkə firewall sınağı deyil. Testlər kontent redaktə/publish işləyir iddiasını yoxlamır; həmin route-lar 404-dür. PGlite single-process davranışı ayrıca PostgreSQL-da çox process race yoxlamasını əvəz etmir.

Son nəticələr `BACKEND-CONTEXT.md` və Agent4 handoff-da saxlanır. Production PostgreSQL, HTTPS real browser, iki real deployment/media/asset ayrılığı, backup/restore, bridge G2 və tam G2-07 offline edit/publish/site, müstəqil Agent10 QA **NOT RUN**-dır. A1 developer testləri release hazır demək deyil.

## Migrasiya və məlumat təsiri

İlkin migration yalnız yeni `cms_*` cədvəllər yaradır. Manual SQL DDL mənbədir, Drizzle schema query mapping-dir; drizzle-kit generate iş axını yoxdur. Runner transaction, checksum və migration-table lock istifadə edir. İlk metadata table yaranması üçün bir migration job işlət; təzə DB-yə bir neçə initial migration runner eyni anda buraxma. Bootstrap paralelliyi ayrıca lock/constraint ilə qorunur və testlidir. Runner sadə DDL-ni semicolon-la bölür; function body və semicolon-lu literal gələndə format dəyişməlidir.

Production bazasına bu sessiyada migration tətbiq olunmayıb. Destructive down yoxdur. Mövcud mühitdə backup → staging migrate → validate → promote qaydasını saxla. Geri dönüş əvvəlki app artefaktı ilə həmin versiyaya uyğun yoxlanmış DB backup restore tələb edir; yalnız image rollback schema rollback sayılmır. Session secret rotasiyası köhnə cookie-ləri invalid edir. Media hələ yoxdur; gələcək backup DB+media+release manifest eyni nöqtədə olmalıdır.

[Backend konteksti](BACKEND-CONTEXT.md), [lisenziya qeydləri](THIRD-PARTY.md), [source snapshot](SOURCE-SNAPSHOT.json).
