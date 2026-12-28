# Cityline public sayt

2026-10-18 cari media: [09 inteqrasiya təhvili](../../docs/agents/09-cityline-media-integration.md). Engine0.1.4; CMS `/media` şəkil/video/PDF upload və istifadələri göstərir. `CITYLINE_MEDIA_DIR` upload diskini, `CITYLINE_PUBLIC_ORIGIN` source usage keçidlərini seçir; default-lar apps/cityline/.data/media və localhost5473-dür. `npm run test:media` üç yerli sınaq faylı ilə qəbul smoke-udur. Private lifecycle/delete hazır deyil; seçilmiş detal refresh düzəlişi DifCMS0.1.4 ilə tətbiq/test olunub. Aşağıdakı köhnə0.1.1/no-upload qeydləri tarixi vəziyyətdir.

Cari təhvil: [ana səhifə və tariflər](../../docs/agents/08-cityline-home-tariffs.md). Sayt renderer-i `vendor/difcms`-dəki DifCMS 0.1.1 arxivindən gəlir. CMS hostu repository kökündə `npm run dev:cms-api` və `npm run dev:cms-admin` əmrləridir; portlar4201/5274 saxlanılıb. Mövcud DB avtomatik migrate/bootstrap edilmir. Lokal dependency bərpası, clean-install məhdudiyyəti və operator backup-u təhvil sənədindədir. Ayrı build üçün `CITYLINE_BUILD_DIR=.next-build` istifadə edin ki açıq preview-nun `.next` keşi pozulmasın.

Agent 7 · Next.js 16.5.3 / React 19.3.1 / next-intl 4.14.9. AZ əsas, `/ru` və `/en` eyni strukturla işləyir. Orijinal biznes mətni AZ-dir; təsdiqsiz tərcümə AZ fallback, noindex/follow və AZ canonical alır. Canlı nümunə `http://127.0.0.1:5473/az` ünvanındadır.

```powershell
npm ci --ignore-scripts --no-audit --no-fund --cache .cache/npm
$env:CITYLINE_CMS_ORIGIN='http://127.0.0.1:4201'
npm run dev
```

5473 yalnız bu sayt üçündür. Mövcud 4100/5173/4200/5273/5373 serverləri dayandırılmır. `next dev --webpack` workspace-dən gələn renderer və module fayllarını yükləyir. Production: `npm run build`, eyni environment ilə `npm start`. Build worker sandbox-da EPERM verərsə icazəli yerli compile mühiti lazımdır.

`CITYLINE_CMS_ORIGIN` yalnız deployment operatorunun verdiyi lokal CMS originidir; istifadəçi inputu deyil. Server `/api/v1/public/entries` published snapshot-larını pagination ilə oxuyur, draft/admin endpoint-lərini və cookie-ni ictimai tətbiqə gətirmir. React request cache təkrar oxunuşu bir request daxilində birləşdirir; fetch `no-store` olduğuna görə yeni request son publication revision-unu alır. Tarif kartı, müqayisəsi və dependency report eyni snapshot-dan gəlir. CMS konfiqurasiya olunanda API xətası 503, unpublish/missing page 404 verir; fixture ilə səssiz əvəz olunmur. Secret tələb olunmur.

Origin verilməsə `migration-fixture` rejimi developer preview üçündür. Bu rejim production readiness demək deyil. Hazırkı 5473 real yerli CMS-ə qoşulub. Disk-backed PGlite developer CMS və builder inteqrasiyasını koordinator yaradıb; onun migration/auth/ETag/publish testləri Agent 7-nin sayt testlərindən ayrıdır. Production PostgreSQL/HTTPS və müstəqil QA NOT RUN.

İndeksləmə default bağlıdır. Yalnız production qərarından sonra `CITYLINE_SITE_ORIGIN=https://cityline.az` və `CITYLINE_INDEXING=production` birlikdə verilir. Localhost, HTTP origin, credentials və path rədd edilir. Canonical heç vaxt preview localhost deyil. Sitemap yayımlanmış və həqiqətən hazır locale səhifələrini oxuyur; RU/EN biznes tərcüməsi təsdiqlənmədiyi üçün sitemap/hreflang-da yoxdur. Dinamik Cityline bloklarının bağlı mətnləri hələ AZ olduğuna görə tək blok başlığını tərcümə etmək həmin locale-i hazır etmir. Core hero/text səhifəsi tam tərcümə + approval ilə öz canonical-ına keçə bilir.

```powershell
npm run typecheck
npm test
npm run test:http
npm run build
npm run licenses
npm run snapshot
```

Testlər developer yoxlamasıdır. `test:http` işlək 5473 serverini oxuyur; `CITYLINE_TEST_ORIGIN` alternativi var. Test fixture-lərindəki tərcümələr məhsul kontenti deyil. Node 24 `stripTypeScriptTypes` test loader-i yalnız TypeScript/JSON modullarını oxuyur; subprocess tələb etməyən `--test-isolation=none` işlədilir.

Kontent mənbələri və konfliktlər [MIGRATION.md](MIGRATION.md), source hash-lər [SOURCE-PROVENANCE.json](SOURCE-PROVENANCE.json), proqram asılılıqları [THIRD-PARTY.md](THIRD-PARTY.md), kod xəritəsi [FRONTEND-CONTEXT.md](FRONTEND-CONTEXT.md). `migrate:source` yalnız saxlanmış public mənbədən module JSON yaradır, CMS-ə yazmır və production import əməliyyatı deyil.

Müraciət formu və saxta uğur mesajı yoxdur: telefon/e-poçt əlaqəsi işləyir. Lead persistence/SMTP, yeni fayl upload/media lifecycle, bridge/SSO, billing/payment və production deployment tamamlanmış elan edilmir. Xarici şəxsi kabinet saxlanılır. Mənbədəki ödəmə linki `#` olduğu üçün ödəniş düyməsi uydurulmayıb. Əhatə plugin-i istifadəçinin son qərarı ilə tam kənardadır.

Məlumat/geri dönüş: Agent 7 DB migration yazmır. `migrationEntries` sabit UUID-lə ilk yerli import üçündür, operator importdan əvvəl DB backup və mövcud entry/revision konfliktlərini yoxlamalıdır. Müvafiq CMS rollback mexanizmi olmadan təkrar seed ilə redaktələri overwrite etməyin. Sayt rollback-i əvvəlki app/module/renderer snapshot-unun qaytarılmasıdır; bunun özü CMS publication pointer-ını geri çevirmir. Production yazısı edilməyib.
