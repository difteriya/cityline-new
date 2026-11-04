# CMS kontent və canlı builder inteqrasiyası

2026-10-17 · koordinator işi · Agent 7 ilə paralel, başqa agent başladılmayıb. Agent 4–6-nın ilkin handoff-ları tarixi mərhələni göstərir; onların “content yoxdur” qeydləri bu əlavə ilə yenilənir.

## İşləyən nəticə

- CMS-də `/content` və `/content/:id`: növə görə siyahı, yeni kontent, AZ/RU/EN başlıqlar, developer manifestindən sahələr, kateqoriya seçimi, SEO sahələri, tərcümə təsdiqi, canlı PageBuilder.
- CMS API `createApplication(config, db, contentDefinitions)` ilə layihə tiplərini qəbul edir. Nüvədə Cityline qaydası yoxdur. Layihə composition-u `modules/cityline/cms-seed.ts` və `cms-main.tsx` daxilindədir.
- `0002_content.sql`: entry draft, dəyişməz published revision, audit və outbox. PATCH/publish/unpublish/restore üçün If-Match; eyni vaxtlı stale yazı 412-dir. Restore yalnız qaralamanı dəyişir. Published snapshot ayrı saxlanır; qaralama redaktəsi public məlumatı dəyişmir.
- Auth tələb edən `/api/v1/entry-types`, `/entries`, `/entries/:id`, `/:id/publish`, `/:id/unpublish`, `/:id/revisions`, `/:id/restore`. Public `/api/v1/public/entries?typeKey=&slug=&offset=` yalnız yayımlanmış snapshot qaytarır. Siyahılar 50-lik səhifələnir.
- Təsdiqlənmiş mətn/payload dəyişəndə RU/EN təsdiqləri sıfırlanır. Cityline frontend fallback və index siyasətini tətbiq edir.
- 20 yeni standart widget: heading, image, video, button, divider, spacer, icon, image-box, icon-box, icon-list, counter, progress, testimonial, tabs, accordion, social-icons, alert, audio, anchor, gallery. Əvvəlki hero/text/features/FAQ/CTA ilə 25 core elementdir. Cityline əlavə 6 modul verir.
- Widget-lər öz React/HTML/CSS implementasiyamızdır. Elementor kodu/plagini və Pro asılılığı yoxdur. Bu, tam Elementor uyğunluğu deyil: nested container/freeform layout, arbitrary HTML/shortcode, animasiyalı counter və media yükləmə daxil deyil. Gallery/siyahı/tab elementlərinin ilkin sahə sayı sabitdir.

## Development başlatma

Root npm workspace yoxdur. Hər app-də öz lockfile-i ilə quraşdırın. Əvvəl renderer, sonra builder build edin. Mövcud preview-ləri dayandırmayın.

```powershell
# apps/cms-api daxilində
npm run build
node --import tsx test-support/cityline-server.ts
# API 4201, disk-backed development PGlite: .cache/cityline/database
# Test login yalnız ignored .cache/cityline/access.json daxilindədir.

# apps/cms-admin daxilində, ayrıca terminal
$env:CMS_API_TARGET='http://127.0.0.1:4201'
$env:CMS_PROJECT_ENTRY='F:/Codex GPT/Cityline/modules/cityline/cms-main.tsx'
npm run dev -- --port 5274

# apps/cityline daxilində, ayrıca terminal
$env:CITYLINE_CMS_ORIGIN='http://127.0.0.1:4201'
npm run dev -- --port 5473
```

İlk dev seed 30 kontenti yaradır/yayımlayır, sonrakı restart mövcud redaktələri əvəz etmir. `.cache/cityline/seed-complete.json` seed markeridir; onu production migration mexanizmi kimi istifadə etməyin. Baza və access faylını birlikdə qoruyun; sirri loga/sənədə çıxarmayın. Production ayrı PostgreSQL istifadə edir.

## Production composition

```powershell
# apps/cms-api
npm run build
node scripts/build-project.mjs ../../modules/cityline/cms-seed.ts
$env:CMS_CONTENT_MODULE='dist/project/definitions.js'
# Əvvəl normal .env, migrate və bootstrap addımlarını README-yə uyğun edin.
node --env-file-if-exists=.env dist/project-main.js

# apps/cms-admin
$env:CMS_PROJECT_ENTRY='F:/Codex GPT/Cityline/modules/cityline/cms-main.tsx'
npm run build
```

`CMS_CONTENT_MODULE` yalnız operatorun seçdiyi etibarlı yerli build artefaktıdır; CMS upload deyil. Production-da admin statik asset-lərinə `/api` reverse proxy və SPA fallback lazımdır; Vite development proxy production servisi deyil. CMS ilə public sayt eyni origin məcburiyyətində deyil; Next server CMS public API-dən oxuyur. Production seed import prosesi, deploy/backup/restore və PostgreSQL/HTTPS yoxlaması hələ tələb olunur.

## Sübutlar

Node 24.15.0/npm 11.12.1, Windows development. API build + 33/33 integration test PASS; CMS admin 24/24 mövcud test PASS və layihə composition production build PASS; renderer 32/32, builder 12/12 PASS və build PASS. Exact lock/license inventarları yenilənib, CMS API/admin üçün 0 əlavə lisenziya review.

Real brauzer: local login → homepage aç → mətn dəyiş → save (public eyni qalır) → publish (public dəyişir) → original mətn save/publish ilə qaytarılır. Hero CTA əlavə edilib. Yeni heading widget əlavə/redaktə və iki undo ilə əvvəlki saved vəziyyətə qayıtma PASS. Tarif kateqoriyası və müqayisə cədvəli PASS. Screenshot: `../../.cache/screenshots/cms-live-widgets.png`. 390px mobil görünüş/menyu PASS, üfüqi daşma yoxdur; RU fallback `noindex, follow` və AZ canonical brauzer DOM-da təsdiqlənib. 1440px desktop hero vizual PASS. Preview restart-dan sonra disk bazası və son redaktə saxlanılıb. Yerli 3 TV tarifinin mənbədə təsdiqlənməmiş upload sahəsi null olaraq düzəldilib; qiymətlər dəyişməyib.

Bu developer sübutudur; müstəqil QA deyil. Cityline nəticələri və SEO yoxlamaları [Agent 7 təhvilindədir](07-cityline.md).

Git deposu olmadığı üçün tətbiq source snapshot SHA256-ları: CMS API `f8ed9020fbb95b368f979ae00e703c89aadd2cc0a79fc53538da874fe3edbbd7`; CMS admin `a1a7416693d1ed1dc0730077138e174a37dbe73879f4f697c9d5c55750850d3b`; builder `52818eac042bf54ca1707f7efe4504ee0ceed6f49ff6f77ca5164ef050131926`; renderer `6d127a225c9a399bc2c69d6f1cf7a49a7906a671eb12898b0ad345c875d1b479`. Snapshot generator-ləri cache, credentials və compiled output-u daxil etmir. Agent 7 app/module snapshot-u ayrıca təhvildədir.

## Açıq sərhədlər

Production PostgreSQL, HTTPS, backup/restore və mərkəzi panel sönülü ikən production müstəqillik testi NOT RUN. Bridge/SSO, media upload, outbox dispatcher, e-poçt/müraciət endpoint-i, chatbot və commercial CRM yoxdur. Revision/restore API var; history UI yoxdur. Kontent silmə/archive API-si yoxdur. Builder preview vizual editor görünüşüdür, public saytın bütün chrome/CSS hissəsinin pixel eyniliyi deyil. RU/EN modul proyeksiyasının tamlığı və şirkət tərcümələri ayrıca tamamlanmalıdır. Mətn və qiymət fərqləri yayımdan əvvəl MIGRATION siyahısı ilə təsdiqlənməlidir. Tema demo bölmələri və əhatə sahələri əlavə edilməyib.
