# Müstəqil CMS interfeysi

2026-10-17 yeniləməsi: CMS content/draft/revision/publish API-si, canlı builder inteqrasiyası və 20 yeni standart widget hazırdır. Cari composition, başlatma və test sübutları üçün [CMS inteqrasiya sənədini](../../docs/agents/07-cms-integration.md) oxuyun. Aşağıdakı A1/Agent 6 qeydləri əvvəlki təhvil sərhədini göstərir.


updatedAt: 2026-10-17; owner: Agent 5; scope: local login, administrators, installation settings; sourceCommit/snapshot: [SOURCE-SNAPSHOT.json](SOURCE-SNAPSHOT.json); status: implemented, developer-verified; release NOT RUN.

Bu, bir quraşdırmanın öz React/Vite/Tailwind/TypeScript interfeysidir. Runtime yalnız eyni origin-də `/api/v1` yerli CMS API-sinə müraciət edir. Platforma tətbiqi, platforma istifadəçisi, ümumi CDN, font xidməti və mərkəzi runtime import yoxdur. Yerli system fontları və app-local bundle istifadə olunur. `packages/ui` və backend faylları dəyişdirilməyib; dizayn ailəsi platformanın isti ağ/navy/teal `idarə.` dilinə uyğundur.

## Başlatma

Node 24+ və app-local npm tələb olunur. Bu qovluqda:

```powershell
npm ci --ignore-scripts --no-audit --no-fund --cache .cache/npm
npm run dev
```

UI: `http://localhost:5273`; Vite `/api` proxy: `http://127.0.0.1:4200`. Portlar strictdir; platformanın 4100/5173 preview-lərinə toxunulmur. Backend `ALLOWED_ORIGINS` daxilində UI origin-i explicit olmalıdır. Browser yazma sorğusunda Origin-i özü verir; adapter `credentials: include` və JSON Content-Type göndərir. API CORS/origin yoxlaması saxlanılır, proxy onu silmir. Vite server yalnız development üçündür.

Production üçün `npm run build` nəticəsi `dist/` statik fayllardır. Eyni origin HTTPS reverse proxy-də `/api/v1` yerli CMS API-sinə, digər route-lar SPA `index.html` fallback-ına yönləndirilməlidir. Bu proxy/HTTPS yerləşdirmə burada implementasiya və sınaq edilməyib. Browser bundle-da secret yoxdur; UI konfiqurasiya üçün secret tələb etmir. API DB/auth secret-ləri backend-in təhlükəsiz environment/secret manager mexanizmində qalır.

## İşləyən ekranlar

- `/`: actual local installation name/ID/core version/created date və iki idarəetmə keçidi; saxta statistika yoxdur.
- `/admins`: serverin opaque cursor-u ilə 25-lik səhifələr, previous cursor stack, loading/empty/error/retry.
- `/admins/new`: name/email/password ilə fixed yerli admin yaratma; şifrə hər submit cəhdində dərhal inputdan silinir, browser storage/log/cache-ə yazılmır.
- `/admins/:id`: actual detail, name update, activate/deactivate confirmation; email/role/password redaktəsi yoxdur.
- `/settings`: installation name, `enabledLocales` az/ru/en, immutable az default/admin locale, read-only local IDs/core/settings versions.
- Auth yoxdur/401: yerli login; public signup və recovery ekranı yoxdur. Əvvəlki private component state unmount edilir. Logout server sessiyasını bağlayır. Öz hesabını deaktiv etmə uğurlu olduqda private UI dərhal bağlanır.

Admin/settings PATCH son GET ETag-ını olduğu kimi If-Match göndərir. 412/428 zamanı dirty input qorunur; ayrı GET son server dəyərini göstərir. İstifadəçi explicit “Son versiyanı formaya götür” etmədən draft əvəz olunmur və stale save təkrarlanmır. Navigation/reload guard dirty ref reyestrindən istifadə edir; successful save yalnız həmin formun qeydini sinxron silir. Session expiry/logout private state-i təmizləyir. Son aktiv admin invariantının authority-si serverdir; 409 AZ mətnlə göstərilir.

## Dəqiq API xəritəsi

Bütün yollar `/api/v1` altında, cookie ilədir. Authoritative DTO/error/cookie siyasəti [CMS API README](../cms-api/README.md), `src/http/schemas.ts`, `src/http/controllers.ts`-dir. App-local `src/api.ts` shared SDK deyil.

| Sorğu | UI davranışı |
|---|---|
| POST `/auth/sign-in/email` `{email,password}` | HTTP-only cookie; ardınca GET `/me` ilə local actor bərpası |
| GET `/me` | `{user:{id,role:"admin"}}`; token saxlanılmır |
| POST `/auth/sign-out` `{}` | Server logout uğurundan sonra private state unmount |
| GET `/installation`, GET `/settings` | `{id,siteName,defaultLocale,enabledLocales,adminLocale,version,coreVersion,createdAt,centralCatalogRef}` + ETag; opaque binding metadata UI-də idarə olunmur |
| PATCH `/settings` | `{siteName,defaultLocale:"az",adminLocale:"az",enabledLocales}` + If-Match |
| GET `/admins?limit=25&cursor=...` | `{items,page:{hasMore,nextCursor}}`; cursor encode olunur, offset deyil |
| POST `/admins` | `{name,email,password}`; 201 local DTO + ETag; password response-da yoxdur |
| GET `/admins/:id` | `{id,name,email,role:"admin",active,version,createdAt}` + ETag |
| PATCH `/admins/:id` | `{name}` yaxud `{active}` + If-Match; 409 LAST_ACTIVE_ADMIN və 412/428 explicit |

Envelope `{error:{code,message,requestId,fieldErrors?}}`; fieldErrors `{path,code,message}`. UI secrets/backend raw message göstərmir, machine code/status-u AZ mətnə çevirir; duplicate email backend `CONFLICT` → yerli hesab mövcuddur. 422 fields correction, 429 gözləmə, network retry, 401 private expiry işləyir. `GET /content-types` və `/modules` descriptor-only olduğundan bu scope-da ayrıca ekran qurulmayıb.

## Developer yoxlaması

```powershell
npm run typecheck
npm test
npm run build
npm run licenses
node scripts/source-snapshot.mjs
```

Final nəticələr [FRONTEND-CONTEXT.md](FRONTEND-CONTEXT.md) və [Agent 5 handoff](../../docs/agents/05-cms-admin.md)-dadır. Unit/component testlər mock-fetch-dir; real HTTP inteqrasiyası ayrıca aparılıb.

Ayrıca test backend üçün CMS API-nin mövcud `dist/` build-i və dev dependencies lazımdır. Tətbiq production bundle-ı backend package import etmir; yalnız test harness həmin local test dependency-lərini oxuyur:

```powershell
node test-support/server.mjs
# Ayrı terminalda npm run dev
# Başqa terminalda:
node test-support/integration.mjs
```

Harness yeni in-memory PGlite engine-də real migration/bootstrap/BetterAuth/Nest/Fastify/Drizzle qurur; hər işəsalmada random local auth secret/password yaradır. Secret yalnız ignored `.cache/test-access.json` faylında coordinator brauzer girişi üçün saxlanır; output-da göstərilmir. 4200-ü başqa process tutursa overwrite/kill edilmir. SIGINT/SIGTERM engine-i bağlayır və access faylını silir; force-kill-dən sonra operator ignored faylı silməlidir. DB heç vaxt diskə/production-a persist edilmir. Test HTTP mutations yalnız bu ephemeral bazadadır. Integration script eyni fixture-də təkrar işləyir; hər dəfə unikal disposable email yaradır və hesabı deaktiv edir.

## Sərhədlər və geri dönüş

Kontent CRUD/publish/media/builder, SSO/bridge, project switcher və module activation yoxdur. İki real CMS deployment/offline full edit+publish, production PostgreSQL, HTTPS/reverse proxy, independent QA və formal axe/performance gates NOT RUN. Developer nəticələri release təsdiqi deyil.

UI dəyişiklikləri schema migration tələb etmir. Rollback əvvəlki uyğun UI artefaktını eyni API müqaviləsi ilə qaytarmaqdır; create/PATCH ilə yazılmış məlumatların geri alınması deyil. Admin deactivate mövcud backend qaydası ilə sessiyaları invalid edir; re-enable köhnə sessiyanı qaytarmır. Hər deployment üçün ayrıca local assets/origin/DB/accounts tələb olunur.
