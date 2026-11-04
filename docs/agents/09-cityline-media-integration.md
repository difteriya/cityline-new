# Cityline mediateka inteqrasiyası

updatedAt:2026-10-18 · owner:Cityline · status: yerli0.1.4 inteqrasiya PASS; refresh düzəlişi tətbiq/test olunub. Snapshot: apps/cityline/SOURCE-SNAPSHOT.json. Production buraxılış deyil. Aşağıdakı cari nəticələr sonrakı hazırlıq qeydlərini əvəz edir.

## Son patch0.1.4 — PASS

Dörd dəyişməz0.1.4 arxivi sahib release.json SHA256/SHA512 ilə yoxlanıb vendor/difcms/0.1.4-ə götürüldü. Root/app offline npm install PASS. SQL/schema dəyişmir; üç migration checksum-u eynidir. API bağlı ikən tam database-before-0.1.4-20261018011133 və uploads-before-0.1.4-20261018011133 backup-ları .cache/media-upgrade altında tamamlandı. upgrade-media-refresh.mjs sahibin explicit0.1.3→0.1.4 operatorunu çağırdı: changed:true/version:0.1.4/ready:true. Bootstrap/reseed və hesab/cookie/port dəyişikliyi yoxdur.

Yekun0.1.4 PASS:30 unit,9 HTTP/SEO,4 media HTTP, CMS build və Next build (TypeScript daxil), data --verify --refresh31 entry, hər iki license inventory review0. Cari API session78346, CMS69132, Next83080; sonradan sessiya ID-lərini faktiki portlarla tutuşdur. Snapshot144 source faylı və71 public source/asset hash-i saxlayır.

Real brauzer regression PASS: eyni şəkil seçili saxlanıldı, açıqlamaya saxlanmamış sınaq mətni yazıldı. Başqa CMS tabında hero upload URL-si ilə save/publish edildi. Mediateka Yenilə həm kartı, həm açıq detalı3 istinada (draft/history/published) yenilədi, saxlanmamış açıqlama qorundu. Sonra ilkin hero save/publish ilə bərpa olundu; indi2 tarixçə istinadı var. Ayrı tabda metadata dəyişdirilib saxlananda əvvəlki dirty panel dəyişiklik xəbərdarlığı verdi, saxla səssiz overwrite etmədən versiya ziddiyyətini rədd etdi. Paralel alt dəyişməsi original “Mediateka sınaq şəkli”nə bərpa edildi; saxlanmamış sınaq açıqlaması saxlanılmadı, sınaq tabları bağlandı. İlkin kontent31-entry audit ilə yenə eynidir.

0.1.3-də tapılan selected-detail refresh FAIL-i bu0.1.4 testləri ilə bağlandı. Son CMS screenshot .cache/screenshots/cityline-media-library.png-dir. Restart zamanı əvvəlki public browser tabı daxili bağlantı xəta səhifəsinə düşdü; URL policy onu yeniləməyi blokladı, başqa URL/browser ilə keçilmədi. Final0.1.4 public render9/9 HTTP və əvvəlki0.1.3 real image publish/loaded browser sübutu ayrılıqda qeyd olunur. Son0.1.4 public tab screenshot-u NOT RUN; yeni screenshot CMS tabındandır.

Sahibin yekun generic təhvili də oxundu:0.1.3 clean npm ci/build/5 starter/operator smoke PASS;0.1.4 eyni clean-origin consumer-də upgrade install/build/5 test/operator smoke PASS, node_modules kopyalanmayıb. Sübut DifCMS docs/reports/consumer-upgrade-0.1.4.json və CITYLINE-CONSUMER-HANDOFF.md. Bu, Cityline-ın öz ayrıca clean npm ci qapısını əvəz etmir.

## Cari tətbiq

### Ana səhifə slayderinin ayrıca qəbul sınağı — 2026-10-18

PASS, DifCMS0.1.4/eyni localhost mühiti. Ana səhifənin9 bölməsi və ilkin image1..4 snapshot-u ignored apps/cityline/.cache/slider-media/before.json-da saxlandı. CMS → Ana səhifə slayderi → hər dörd şəkil sahəsinin Mediatekadan seç düyməsi actual UI ilə sınaqdan keçirildi. Birinci slayda mövcud upload JPEG seçildi;2/3/4 üçün müvafiq slide-3/slide-4/slide-2 mediateka faylları seçildi. Picker yalnız Şəkillər filtri göstərdi; ayrıca alt mətnlər dəyişmədi.

CMS-də saxla public-də dörd ilkin URL-ni saxladı. Yayımla/təsdiqlə sonrası ana səhifə browser DOM-u dörd yeni URL-ni göstərdi, hamısı complete/naturalWidth>0. İkinci slayd düyməsi dəyişdirilmiş slide-3.jpeg-ni aktiv göstərdi. Screenshot .cache/screenshots/cityline-slider-media-published.png sınaq yayımına aiddir. Sonra bütün dörd original fayl yenə mediatekadan seçilib saxla/yayımla edildi; public DOM-da slide-1..4 düzgün sıra və hamısı loaded:true. --verify --refresh31 draft/public entry, qiymət və locale approvals qorunması PASS. Kod/SQL/asset upload dəyişməsi yoxdur; yalnız sınaq revision/history əlavə olundu. Bu sınaqdan sonra production deploy edilməyib.

Dörd DifCMS0.1.3 tarball vendor/difcms/0.1.3 altındadır; SHA256 və npm integrity sahib release.json ilə yoxlanıb. Root/app package-lock offline npm install ilə uyğunlaşdırılıb. Sibling source import, köhnə generic surətdə patch və node_modules kopyası yoxdur. Köhnə arxivlər saxlanılıb. API4201, CMS5274, sayt5473 və yerli hesablar qorunur.

modules/cityline/dev-server.ts createApplication-in dördüncü arqumentinə citylineMediaOptions verir. Persistent upload yolu apps/cityline/.data/media; CITYLINE_MEDIA_DIR ilə dəyişir. .data Git və source snapshot-dan çıxarılıb. PublicSources mövcud28 faylı yerində saxlayır. Xarici audit PDF-i ayrıca istinaddır: ilkin kataloq29, üç sınaq upload-dan sonra32 fayl.

media-host.ts literal source URL-lərini label/path/href ilə generic draft/published/history scanner-ə əlavə edir. Missing source tree/symlink/limit xətası fail-closed-dur. Bu yalnız yoxlanılmış literal istinadları əhatə edir; dynamic runtime URL-lərin tam inventarı deyil. Seed/template istinadları konservativ sayılır. Source-suz deployment üçün reviewed manifest adapteri lazımdır. “İstinad tapılmadı” silmək üçün zəmanət deyil.

Next rewrite yalnız UUID public upload fayllarını API-yə ötürür, MP4 kimi rəqəmli extension də işləyir; admin/catalog/upload route-ları sayt üzərindən açılmır. CMS Vite /api proxy-si qalır. Əsas image sahəsi media/image, audit sənədi media/pdf; home image URL policy picker-i image ilə məhdudlaşdırır. Audit yerli UUID PDF qəbul edir, hesab/ödəniş URL qaydası yumşalmır. Mediateka alt mətni səhifənin lokalizə alt mətnini əvəz etmir.

## Migration və data

upgrade-media-core.mjs --capture installation və31 draft/public entry-ni credentialsiz ignored .cache/media-upgrade/before.json-a saxladı. API bağlandı, tam qapalı PGlite backup apps/cityline/.cache/media-upgrade/database-before-0.1.3-20261018003358 qovluğuna tamamlandı. Explicit migrate(db) additive0003_media.sql, sahib guarded0.1.2→0.1.3 operatoru core metadata/audit tətbiq etdi. Repository ready PASS; təkrar çağırış changed:false/version:0.1.3/ready:true. Startup automigrate/bootstrap/reset/reseed etmir.

Backup ayrıca açılıb: eyni installation və core0.1.2 təsdiqləndi; canlı bazaya restore edilmədi. --verify mövcud admin login, eyni installation və31 entry-nin id/slug/title/payload/typeKey/localeApprovals sahələrinin əvvəlki surətlə bərabərliyini təsdiqlədi. Tariflər və dil təsdiqləri dəyişməyib. Xidmətlərdə sınaq save/publish/restore yeni revision/history yaradır; revision ID/timestamps bərabərliyi iddia edilmir.

Rollback: bütün writer-ləri dayandırıb köhnə paketlər və qapalı0.1.2 backup-u birlikdə bərpa et; köhnə API-ni yeni metadata bazasına qoşma. Təkcə SQL3 cədvəlini silmə. Sonrakı media metadata/history bu rollback-də itə bilər, upload diskini də eyni backup sərhədində saxla. Production Plesk daimi storage yolu, PostgreSQL/HTTPS və restore ayrıca qapıdır.

## Faktiki qəbul

Mühit Windows, Node24.15.0, npm11.12.1, Next16.4.2, Vite8.3.4, TypeScript7.0.2; localhost HTTP/disk PGlite.

| Yoxlama | Nəticə |
|---|---|
| Cityline unit/integration | PASS30/30; source scan/fail-closed və audit PDF qaydası daxil |
| Public HTTP/SEO | PASS9/9;19 hero, üç locale,1 H1, noindex/404/sitemap |
| Media HTTP | PASS4/4; catalog401, public admin/upload404, site/published/history usage, hər iki proxy-də JPEG/MP4/PDF SHA bərabərliyi, nosniff, PDF attachment, MP4 Range206, stale metadata412 |
| TypeScript | PASS |
| CMS production build | PASS; mövcud use-client/500kB chunk xəbərdarlığı qalır |
| Next production build | PASS ayrıca.next-build; son MP4 rewrite düzəlişindən sonra təkrar exit0 |
| Data preservation | PASS31 draft/public entry və eyni installation/admin login |
| License inventory | root224 locked/155 installed/15 direct, app132/60/10; review0 |
| Müstəqil QA/production PG/HTTPS/storage restore | NOT RUN |

Brauzerdə actual file chooser ilə JPEG, valid birsəhifəli PDF və FFmpeg-in yaratdığı birsaniyəlik MP4 upload edildi. Axtarış və metadata save PASS. Xidmətlər → Başlıq → Şəkil ünvanı → Mediatekadan seç yeni URL-ni canlı preview-a verdi; səhifənin alt mətni qorundu. Saxla public köhnə şəkli saxladı; yayımla/təsdiqlə saytda upload şəklini göstərdi (complete true/naturalWidth2560). Sonra ilkin /original/slide-1.jpeg saxla/yayımla ilə bərpa edildi; public və31-entry audit PASS. Test şəkli tarixçə istinadını saxlayır; video/PDF-də istinad yoxdur.

Üç sınaq faylı yerli mediatekada qalıb: cityline-xidmetler-hero.jpeg, cityline-media-qa.mp4, cityline-media-qa.pdf; mənbələri .cache/media-fixtures-dədir. Image caption sınaq olduğunu bildirir. Şəkil aktiv səhifədə deyil, revision history-dədir. Generic delete endpoint yoxdur, DB/diskdən gizli təmizləmə edilməyib. Sübut .cache/screenshots/cityline-media-library.png.

Tarixi0.1.3 FAIL: list Yenilə sonrası seçilmiş detal köhnə usages saxlayırdı, kart yeni say göstərirdi. Sahib DifCMS sessiyasına göndərildi və yuxarıdakı0.1.4 patch/regression ilə həll edildi.

Cityline clean npm ci NOT RUN; mövcud quraşdırmada offline npm install PASS. Generic source/build/clean consumer nəticələri sahib handoff-unda saxlanılır və Cityline qəbulunu əvəz etmir. Production deploy/GitHub push yoxdur. Private media lifecycle, delete, variant/transcode və antivirus scan scope-da deyil; upload UUID URL-ləri ictimai fayldır.

## Tarixi hazırlıq qeydləri (cari nəticə deyil)

2026-10-18. DifCMS sessiyasındakı insanın “CMS-ə mediateka əlavə edək” və “Bu düzəlişləri cityline-ın cms-nə də tədbiq edək” mesajları read_thread ilə təsdiqləndi. Sahib sessiya generic upload/storage/admin/usage müqaviləsini hazırlayır. Bu fayl onun təhvilini gözləyən Cityline host hissəsidir; **upload/mediateka hələ Cityline-da hazır deyil**. Cari tətbiq olunan paketlər0.1.2 hero release-dir, mediateka release-i deyil. Bu iş hero tapşırığının tamamlanmasını əvəz etmir.

## Mövcud mənbələr

- Static public root: `apps/cityline/public/`; Vite CMS-in publicDir-i də həmin qovluqdur.28 media faylı:15 JPEG,11 WebP,2 SVG; video/PDF hazırda bu root-da yoxdur. Mətn/font faylları media idxalına daxil deyil.
- `node apps/cityline/scripts/discover-media.mjs` read-only inventar yaradır: URL, ölçü, SHA256, published CMS entry/revision/JSON path əlaqələri və modules/cityline + site src daxilində literal source file/line istinadları.
- Ignored nəticə `apps/cityline/.cache/media-discovery/public-assets.json`;11 unikal asset published JSON-da istinad olunur. Qalanları “istifadəsiz” elan etmə: kod/CSS, dynamic URL, qaralama və revision istinadları tam usage provider ilə birləşdirilməlidir. Source reference runtime istifadənin qəti sübutu deyil.
-19 hero `builderPage.sections[*].props.image`; lokalizə alt `localizedProps.az/ru/en.imageAlt`. Home slider image1..4 və feature/IPTV şəkilləri props-dadır. Kampaniya əsas şəkli payload.image, qalereya payload.gallery[*].url; əlavə `imageAlt`, logo/header/footer/code/CSS istinadları var.
- CMS/API4201, CMS5274, sayt5473; PGlite `apps/cms-api/.cache/cityline/database/` qorunmalıdır. Məxfi access faylı, DB və cookie mediatekaya/manifestə daxil edilməməlidir. Production Plesk media yolu hələ operator tərəfindən seçilməyib.

## Sahib müqaviləsi READY olduqda

1. DifCMS `docs/CITYLINE-CONSUMER-HANDOFF.md`-dən yeni version/contract, generic operator və qəbul nəticəsini oxu; hazır olmayan props/endpoints uydurma. Yeni arxivləri versiyalı vendor altına SHA/integrity yoxlaması ilə kopyala, dörd paketi və app renderer lockfile-ını uyğunlaşdır.
2. Host storage root/public URL, static source import və usage provider adapterlərini yeni generic müqaviləyə uyğun bu depoda qur. Mövcud28 faylı qeydiyyatla göstər; əsli və URL-ləri silmə/köçürmə. Dedup/hash, source-managed/read-only asset anlayışını sahib API-yə uyğunlaşdır.
3. Published+saved draft+revision JSON və kod/static reference mənşələrini generic usage servisinə ver. Yalnız qismən scan əsasında təhlükəli “silinə bilər” statusu göstərmə. Referenced media silinməsinin davranışını sahib müqaviləsindən götür.
4. Mövcud DB/admin/session/publication və0.1.2 hero şəkillərini qoruyan backup/guarded upgrade tətbiq et; bootstrap/reset/reseed yoxdur. Yalnız bu layihənin preview-lərini lazım olsa restart et.
5. CMS browser-də image/video/PDF upload, supported type/size, media seçimi→hero save/publish→sayt, imageAlt və usage statusunu yoxla. İstifadə olunan/istifadə olunmayan/source-managed, yetkisiz fayl girişi və cross-project isolation testləri sahibinin generic sübutu ilə Cityline host qəbulunu birləşdirməlidir. Sınaq mediasının son vəziyyətini qeyd et; production deploy etmə.
6. Bu faylı,08 hero təhvilini və FRONTEND-CONTEXT-i real nəticələrlə yenilə. Production PostgreSQL/HTTPS/storage backup/restore və müstəqil QA ayrıca qalır.

## Müqaviləyə uyğun hazırlıq — 2026-10-18

DifCMS MEDIA-LIBRARY.md müqaviləsi oxundu;0.1.3 hələ READY deyil. `modules/cityline/media-host.ts` host source callback-ı hazırdır: Header/Footer/CSS və digər Cityline source-dakı literal /brand, /original, /api/v1/media/files URL istinadları, label/path və uyğun public href. Missing source tree, symlink və scan limitləri xəta verir; boş nəticə ilə saxta unused statusu çıxarmır. Mənbə qovluqları deployments-də saxlanmalıdır; build-only source-suz deployment üçün ayrıca reviewed source manifest adapteri lazımdır. CMS draft/published/history generic scanner-in məsuliyyətidir.

Storage default `apps/cityline/.data/media`, `CITYLINE_MEDIA_DIR` ilə dəyişdirilə bilər; public sources `apps/cityline/public/`. `.data/` Git ignore-dur. Public origin `CITYLINE_PUBLIC_ORIGIN` və ya yerli5473-dür. Bare HTTP(S) origin yoxlanır, credential/path/query qəbul olunmur. Backend-də bu options hələ qoşulmayıb:0.1.3 paketi və explicit0003 media migration gözlənilir.

Next config yalnız UUID media fayl yolunu /api/v1/media/files/... API-yə rewrite edir; admin/upload route-ları public saytda proxy edilmir. CMS Vite-nin mövcud /api proxy-si qalır. Cityline home manifest image controls-a image URL policy əlavə olundu ki, yeni generic picker şəkil filtri ilə işləsin.

29 unit/integration və TypeScript PASS (3 host adapter testi daxil). Operator host script `upgrade-media-core.mjs --capture`31 draft/public entry + installation backup-u credentialsiz `.cache/media-upgrade/before.json`-a saxladı. --upgrade yalnız yeni0.1.3 paket/operator, API shutdown və tamamlanmış DB/media backup-dan sonra işlədilməlidir; migrate(db) + guarded core upgrade + ready yoxlaması edəcək. SQL3 hələ tətbiq olunmayıb. Test fixture-ləri ayrıca ignored .cache/media-fixtures-dədir: mövcud JPEG surəti, Node ilə valid1 səhifəliPDF və FFmpeg ilə1 saniyəlik yaşıl160×90 H.264 MP4. Heç biri hələ upload edilməyib.

Hazırda heç bir yeni upload/mediateka capability-si işlək elan edilmir. Digər sessiyaya cavab mesajı göndərilməyib.
