# Vahid platforma paneli

Agent 3-ün müstəqil npm tətbiqi. React/Vite/TypeScript/Tailwind istifadə edir. Backend `apps/platform-api`-dir; bu tətbiq onu dəyişmir. Paket private/UNLICENSED-dir, üçüncü tərəf lisenziyaları ayrıca inventardadır.

## İşə salma

Node 24+ və npm tələb olunur. Bu qovluqda `npm ci --ignore-scripts`, sonra `npm run dev`. Default lokal ünvan `http://127.0.0.1:5173`. Vite `/api` sorğularını `http://localhost:4100`-ə proxy edir. Backend-in `ALLOWED_ORIGINS` siyahısında istifadə etdiyiniz dəqiq origin (`http://127.0.0.1:5173` və/və ya `http://localhost:5173`) olmalıdır. Brauzer Origin header-ini özü göndərir; frontend onu saxtalaşdırmır.

Production: `npm run build`, `dist` fayllarını HTTPS origin-də verin; həmin origin-in `/api` prefiksini backend-ə reverse proxy edin. SPA marşrutları üçün `index.html` fallback lazımdır. Cookie üçün ayrıca domen paylaşılması yoxdur. Backend AUTH_BASE_URL/ALLOWED_ORIGINS və etibarlı proxy qaydalarını Agent 9 real topologiya üzrə qurmalıdır. `dist` source-level `packages/ui` importlarını artıq özünə daxil edir.

Mövcud PostgreSQL backend-i üçün bootstrap/giriş təlimatı [API README](../platform-api/README.md)-dədir. Demo rejim və sabit hesab yoxdur. Şifrə və sessiya tokenlərini Vite environment dəyişənlərinə yazmayın: brauzer bundle-a düşə bilər. API sabit same-origin `/api/v1` prefiksindən istifadə edir.

## Hazır imkanlar

- HttpOnly cookie giriş/çıxış və `/me` ilə session restore.
- Superadmin üçün cursor-paginated müştəri/layihə siyahısı, yaratma və redaktə.
- ETag/If-Match, 412 zamanı form məlumatlarının saxlanması.
- Deaktivləşdirmə/arxiv üçün izahlı təsdiq.
- Yeni customer hesabı və explicit layihə təyinatları; yaradıldıqdan sonra hesaba baxış/deaktivləşdirmə.
- Müştəri kabinetində yalnız icazəli layihələr və adi CMS giriş keçidləri.
- URL əsaslı layihə dropdown-u, refresh/back/tab ayrılığı, saxlanılmamış form qorunması.
- Bütün selector məlumatları cursor sonuna qədər alınır; əsas siyahılar 25-lik real səhifələnir. Axtarış/filtr uydurulmayıb.

## Aydın məhdudiyyətlər

User list API-si yoxdur. Membership GET mövcud projectIds siyahısını qaytarmır; ona görə mövcud təyinatların redaktəsi təqdim edilmir. SSO/launch və CMS runtime yoxdur; avtomatik giriş deaktivdir. Maliyyə/support/müqavilə ekranları və saxta statistika yoxdur. Lokal account recovery e-poçtu/MFA backend-də hazırlanmayıb.

## Developer yoxlamaları

- `npm run typecheck`
- `npm test` — jsdom komponent testləri və API adapter testləri, mock fetch. Bunlar real server/browser testini əvəz etmir.
- `npm run build`
- `node scripts/inventory.mjs` — quraşdırılmış paketlərin lisenziyaları və mənbə snapshot-u.

Real API inteqrasiya sınağı üçün əvvəl API tətbiqində `npm ci --ignore-scripts` və `npm run build` edin. Sonra burada `npm run test:harness`, ayrıca terminalda `npm run dev`, sonra `node test-support/integration.mjs`. Harness PGlite ilə faktiki Nest/Fastify/BetterAuth/Drizzle backend-i işlədir və yalnız loopback interface-ə bind olunur. Production PostgreSQL deyil.

Harness təsadüfi şifrələri ignored `.test-access.json`-a yazır; bu yalnız lokal developer giriş mexanizmidir, dəyərləri loga/hesabata çıxarmayın və paylaşmayın. Fayl Unix-də 0600 yaranır; Windows-da qovluğun yerli istifadəçi ACL-i qorunmalıdır. Normal stop faylı silir; məcburi kill-dən sonra faylı özünüz silin. Production build onu daxil etmir. Fixture-lər Fəridə/dörd layihə və ayrı QA müştərisidir, production seed deyil.

[Frontend konteksti](FRONTEND-CONTEXT.md), [lisenziyalar](THIRD-PARTY.md), [source snapshot](SOURCE-SNAPSHOT.json), [Agent 3 təhvili](../../docs/agents/03-platform-admin.md).
