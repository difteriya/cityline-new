# DifIntel / DifCMS / Cityline ayrılması

2026-10-18 latest: Cityline vendor0.1.5 reusable repeater controls istehlak edir; slider manifest/renderer/data conversion bu depodadır. Generic source DifCMS-də qalıb. [Dinamik slayder təhvili](../agents/10-cityline-dynamic-slider.md). Gələcək CMS Cityline hosting/subdomenindədir; indi deploy yoxdur, DifIntel VPS-i ayrıdır.

2026-10-18 current: Cityline consumes vendor/difcms/0.1.4 packages with its own media host adapter; SQL0003 and explicit guarded metadata upgrade applied locally. Media upload/picker/publish tests PASS; selected-detail refresh dependency resolved/tested with DifCMS0.1.4. See [media integration](../agents/09-cityline-media-integration.md). Earlier0.1.1/WIP statements below are historical.

**Son Cityline inteqrasiyası:** [08-cityline-home-tariffs.md](../agents/08-cityline-home-tariffs.md) bu ayırma anındakı Cityline WIP qeydlərini yeniləyir. Cityline indi öz `vendor/difcms` arxivlərindən 0.1.1 istehlak edir; ana səhifə və qiymət yayımı yerli bazada tətbiq/test olunub. Köhnə generic source surətləri istifadə edilmir, amma yerli DB hələ köhnə apps/cms-api/.cache/cityline yolundadır və silinmir.

2026-10-17, istifadəçi adları və qovluqları təsdiqləyib.

| Məhsul | Aktiv mənbə | Scope | Hədəf |
|---|---|---|---|
| DifIntel | `F:\Codex GPT\DifIntel` | Müştəri/layihə kataloqu, kommersiya idarəsi, CMS keçidləri | Sahibin VPS-i, ayrıca PostgreSQL |
| DifCMS | `F:\Codex GPT\DifCMS` | Generic CMS backend/admin, manifestlər, canlı builder, SSR renderer | GitHub-dan reusable versiyalı məhsul; hər layihədə müstəqil quraşdırma |
| Cityline | `F:\Codex GPT\Cityline` | Cityline saytı, öz tipləri/şəkilləri/skin-i, CMS quraşdırmasının composition-u | Plesk, ayrıca PostgreSQL; Node.js/PG mövcudluğu istifadəçi tərəfindən təsdiqlənib |

İki yeni qovluq ayrıca Git depolarıdır; istifadəçinin private GitHub origin-ləri bağlanıb. İlkin yoxlama/commit/push uyğun məhsul sessiyasına təhvil verilib; production deploy edilmir. Kod sirlər, .env, node_modules, build output, keş və development DB olmadan çıxarılıb. DifIntel npm namespace-i `@difintel`, DifCMS `@difcms`-dir. Hər kökdə AGENTS/PROJECT/README/SESSION-HANDOFF/DEPLOYMENT var. Yeni sessiyaların nəticələri və source Git commit-ləri öz depolarında saxlanılır.

Cityline daxilində `apps/platform-*`, `apps/cms-*`, `packages/*` əvvəlki açıq preview-lər və mövcud development DB üçün müvəqqəti uyğunluq surətləridir. Onları indi silmək/move etmək olmaz. DifIntel/DifCMS üzrə yeni development yalnız yeni depolarda edilir. Cityline-ın reusable engine istehlakı növbəti DifCMS versioned artefakt/starter işi ilə köhnə relative import-lardan çıxarılacaq; bu keçid hələ tamamlanmayıb. Eyni generic düzəlişi iki depoda ayrı-ayrı inkişaf etdirməyin.

Yeni sessiyalar:

- DifIntel: `01a14b01-1f9f-7c63-83ed-9ebe17fa6ae2`
- DifCMS: `01a14b01-37da-71c2-aa82-47efb6fde0c6`

2026-10-17 tarixli “Sənə aid olmayan bölümləri ona uyğun olan layihə və sessiyaya göndər” göstərişi əsasında hər məhsulun qalan yoxlama, sənədləşdirmə və ilkin private GitHub push işi öz sessiyasına mesajla təhvil verilib. DifIntel və DifCMS development-i bu Cityline sessiyasında aparılmır. Bu sessiya Cityline-da qalır. Yeni agent başladılmayıb.

## Cityline-da saxlanılan hazırkı iş

İstifadəçi ana səhifənin font/menu/layout/şəkillərini orijinal cityline.az ilə eyni istədi. Orijinal Space Grotesk (SIL OFL), 4 slayd, service/feature/speedtest/IPTV/payment/technical quruluşu üçün source hazırlanıb. Daha sonra tariflər istisna edildi: citynet.az tipli hər-kart TV toggle və CMS-dən gələn qiymətlər. Generic money field DifCMS-ə köçürülüb; dəyərlər DB-də integer qəpik, UI-də AZN olaraq idarə edilir.

`modules/cityline/home-*`, `TariffCards.tsx`, `tariff-options.ts`, `original.css`, yeni Header/Footer və local media/font hazırkı source dəyişiklikləridir. Cityline 19 unit test və typecheck PASS. Yeni home composition-u **mövcud DB-yə tətbiq edilməyib**. `apps/cityline/scripts/apply-home-design.ts` yalnız localhost üçün prepared migration-dır, saved-versus-published bərabərliyi və ETag ilə qorunur, əvvəlki JSON-u ignored cache-ə yazar. Sayt preview əsas route-da HTTP200-a qaytarılıb; yeni dizaynın son vizual/HTTP/build qapıları hələ NOT RUN-dır. Root `not-found` dynamic root layout-la zidd olduğundan rəsmi Next `global-not-found` convention-u və config flag-i tətbiq edilib.

Növbəti Cityline işi: DifCMS release/starter inteqrasiya sərhədini sabitləşdir → module definitions/CMS assets composition-u yenilə → local home migration → desktop/mobile vizual yoxlama → hər kart TV toggle + CMS qiymət save/publish end-to-end → build/HTTP tests → təhvil. Mövcud WP-yə yazılmır, əhatə sahələri və tema demo rəyləri əlavə edilmir. TV qiymətləri explicit internet+TV rekordlarından gəlir; sabit +5 və ya Citynet qiyməti istifadə edilmir. Telefon addon qiyməti təsdiqlənmədiyi üçün hazırda TV toggle var.

## Database qərarı

DifIntel VPS bazası ilə Cityline Plesk bazası ayrıdır. WordPress MySQL yeni generic CMS-in runtime bazası olmayacaq; approved content ETL/import ilə PostgreSQL-ə köçürüləcək. Hər quraşdırma üçün ayrı DB/role/auth secret/media, migrate-dən əvvəl backup, staging import, row/content count, revision/publication və restore sınağı lazımdır. Hazır preview disk-backed PGlite-dir; real Plesk PostgreSQL-ə hələ qoşulmayıb. Development bazası kopyalanmaqla production migration olmuş sayılmır.

Private GitHub origin-lər bağlanıb: https://github.com/difteriya/difintel və https://github.com/difteriya/difcms. Connector köhnə Paertner hesabını seçir, lakin lokal Git-də repo-local credential.username=difteriya ilə hər iki origin üçün ls-remote exit0 təsdiqlənib. İstifadəçidən təkrar reconnect tələb olunmur. İlkin yoxlamada remote branch-lər boş idi. Repo görünürlüğü dəyişdirilmir; commit/push nəticəsini məhsulun öz sessiyası və verification sənədi göstərir.

## Təhvil anındakı əlavə yoxlamalar

DifIntel API ayrılmış depoda build +28 test PASS; admin build və 16 test PASS. Admin default forks test start-ı timeout verib; `--maxWorkers=1 --no-file-parallelism --pool=threads` retry exit0 ilə keçib və nəticə DifIntel sessiyasına verilib. DifCMS API build +33 test PASS; renderer clean npm ci/build +32 test PASS. Builder/admin build və testləri DifCMS sessiyasına təhvil verilib. Qalan asılılıqlar üçün clean npm ci bu mühitdə ilişdiyindən üçüncü tərəf dependency faylları ayrıca yeni node_modules-a fiziki bərpa edilib; bütün direct exact versiyalar və yeni depo daxilində file: linklər təsdiqlənib. Bu, təmiz install gate-in keçməsi demək deyil. Heç bir dependency/runtime link-i Cityline-a qaytarılmır. Mövcud preview serverləri və development bazaları saxlanılıb. Təhvil zamanı koordinatorun bu məhsullarda aktiv copy/staging/test prosesi qalmayıb.
# Cari inteqrasiya — 2026-10-18

Bu sənəddəki əvvəlki ayırma qeydləri tarixidir. Cari normativ təhvil docs/agents/08-cityline-home-tariffs.md-dir: Cityline öz vendor/difcms/0.1.2 arxivlərindəki dörd DifCMS paketini istehlak edir; sibling source və köhnə generic source entry yoxdur. Home9 editable bölmə, CMS qiymət/toggle,19 daxili səhifədə CMS hero şəkli yerli bazaya tətbiq/yoxlanıb. Core metadata0.1.2, SQL schema əvvəlki baseline-dır; production PostgreSQL/HTTPS/deploy/QA ayrıca qalır.

