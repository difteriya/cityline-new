# Cityline ana səhifə, tarif və DifCMS consumer təhvili

Tarix: 2026-10-17, Asia/Baku. Bu sənəd əvvəlki ayırma/WIP statusundan üstündür. Development qəbuludur; production buraxılışı deyil.

## Nəticə və ownership

Cityline-a məxsus mənbə bu depodadır: `modules/cityline`, `apps/cityline`, yeni `apps/cityline-cms`, kök CMS host manifesti və `vendor/difcms`. DifCMS generic API/admin/builder/renderer mənbəyi yalnız ayrıca DifCMS layihəsində hazırlanıb; dörd 0.1.1 tarball SHA256 ilə yoxlanaraq Cityline-a gətirilib. Versiya və arxiv integrity-ləri `vendor/difcms/release.json`-dadır. Hazır runtime digər Codex sessiyasını və ya DifCMS sibling source qovluğunu oxumur.

Ana səhifə əvvəlki 5 bölmədən orijinal kontentli 9 bölməyə keçib: slayder, tariflər, xidmətlər, hərəkətli mətn, üstünlüklər, sürət testi, IPTV, ödəniş təqdimatı və texniki işlər. Space Grotesk (OFL), orijinal lokal şəkillər, Cityline rəngləri saxlanılıb. Tarif dizaynı istifadəçinin Citynet istəyi üzrə dəyişib. WP və production sayt dəyişdirilməyib; əhatə sahələri və tema demo bölmələri əlavə olunmayıb.

Headerdə Ailə üçün/Biznes üçün keçidləri AZ/RU/EN interfeys mətnləri ilədir. Yeni `/az/biznes` səhifəsi CMS-də redaktə edilən hero və xidmət mətnləridir; bu səhifə WordPress-dən köçürülmüş kimi göstərilmir. Biznes menyusu qısadır, Təklif al mövcud əlaqə səhifəsinə aparır. Form göndərişi və təsdiqlənməmiş SLA/qiymət iddiaları əlavə olunmayıb. Araşdırma və gələcək təkliflər: `docs/citynet-review-and-cityline-navigation.md`.

## İşləyən host və məlumatların qorunması

- API: kökdən `npm run dev:cms-api`, `modules/cityline/dev-server.ts`, port4201.
- Admin: kökdən `npm run dev:cms-admin`, `apps/cityline-cms/vite.config.ts`, port5274. Öz entry/publicDir/proxy və React dedupe-si var.
- Sayt: `apps/cityline` daxilində `CITYLINE_CMS_ORIGIN=http://127.0.0.1:4201`, `npm run dev`, port5473.
- Production build sınağında `CITYLINE_BUILD_DIR=.next-build` açıq preview-nun `.next` keşindən ayrıdır. CMS build: kökdən `npm run build:cms-admin`.

Mövcud development DB və access konfiqurasiyası hələ `apps/cms-api/.cache/cityline/` daxilindədir. Bu yol generic source istifadəsi demək deyil və **silinməməlidir**. Yeni startup yalnız migration checksum-larını yoxlayır; migrate/bootstrap/reseed etmir. Hesablar, secret, cookie prefix, installation ID və portlar qorunub. Yalnız əvvəlki Cityline API/CMS preview prosesləri müəyyən edilərək əvəz olunub; digər layihə preview-lərinə toxunulmayıb.

31 yayımlanmış entry və uyğun saved draft-lar `apps/cityline/.cache/upgrade/content-before-0.1.1.json`-a yazılıb. Köhnə API dayandırıldıqdan sonra database qovluğunun ayrıca fiziki backup-ı `database-before-0.1.1-*` kimi həmin ignored qovluqdadır. DifCMS sahibinin guard-lı operatoru `scripts/operators/upgrade-core-0.1.0-0.1.1.mjs`-ə kopyalanıb (SHA256 `e7a960159c579dc1563d07451269d964825a1fbda64b2433f81baef413ca39da`). Cityline wrapper-i installation ID-ni backup-dan götürüb migration baseline/active core/admin/versiya yoxlamaları ilə yalnız core metadata-nı 0.1.1-ə keçirib. Ready endpoint200/coreVersion0.1.1, əvvəlki hesabla login və content access keçib. Real PostgreSQL backup/restore sınağı deyil.

`apply-home-design.ts` əvvəlki home JSON-unu ayrıca backup edir, pending draft varsa yazmır, ETag ilə saxlayıb yayımlayır. Köhnə hero başlığı, tarif reference-ləri və əlavə custom blokları saxlanır. `apply-business-page.ts` mövcud biznes səhifəsini əvəz etmir. Hər iki skript təkrar icrada kontenti dəyişmədən exit0 verib.

## Qiymət və canlı builder sübutları

Qiymət yalnız `cityline.tariff` published record-dan gəlir. İnternet və internet+TV ayrı rekorddur; sabit əlavə haqq yoxdur. TV rekordu yoxdursa/qeyri-müəyyəndirsə switch deaktivdir. Müqayisə maksimum3 internet planını cari seçilmiş paketinə görə göstərir. `TariffCards.tsx` həm sayt, həm CMS önbaxışında eyni komponentdir. ServicesBlock/TechnicalBlock da ortaqdır.

Brauzerdə 200 Mbps internet+TV qiyməti 30 → **32,75 AZN** dəyişdirilib:

1. UI saxladıqdan sonra saved payload `"3275"`, public payload `"3000"`: PASS.
2. UI publish/təsdiqdən sonra hər ikisi `"3275"`: PASS.
3. Saytda 200 Mbps TV switch-i **32.75 ₼** göstərib; digər internet kartları30/45 qalıb: PASS.
4. Üç TV switch-i birlikdə və müqayisə32.75/35/50, birinci söndürüldükdə25/35/50: PASS.
5. UI ilə ilkin30 AZN saxlanıb/yayımlanıb; saved/public `"3000"`, mobil TV switch30: PASS. Test qiyməti saxlanılmayıb.

TV rekordlarında upload məlum deyil/null-dır. Cityline definition-da səhvən required:true idi; false edilib, saxta upload yazılmadan qiymət save/publish keçib. Regression testi əlavə edilib. Naməlum upload və internet qiyməti2500 bütün mərhələlərdə qorunub.

CMS önbaxışında boş `typeKey=` sorğusu xidmət/settings siyahısını gizlədirdi. Cityline hostu indi unfiltered published API-ni pagination ilə bir dəfə oxuyur və layihə tiplərini həmin snapshot-dan ayırır. 5 xidmət kartı görünür. Pozulmuş cursor və ikinci səhifə üçün2 regression testi var. CMS-də9 bölmə, sıra dəyişməsi və undo PASS; testdən sonra sıralama bərpa olunub, bu yoxlama saved kontenti dəyişməyib.

## Yoxlamalar

- PASS: Cityline22 unit/integration məzmun testi; TypeScript yoxlaması.
- PASS: 8 HTTP/SEO testi — redirect, AZ/RU/EN SSR/one-H1/canonical, fallback noindex, 404, sitemap/robots, real əlaqə və JSON-LD.
- PASS: paketlənmiş DifCMS ilə CMS admin production build. Vite SPA build-də use-client direktiv xəbərdarlığı var; browser controls işləyir.
- PASS: desktop1440 və mobil390 ölçüsündə canlı tarif/header yoxlaması; mobil document width375=scrollWidth375 (scrollbar çıxılmaqla), üfüqi daşma yoxdur. Ailə/biznes keçidi və fərqli menyu yoxlanıb.
- PASS: son Cityline Next production build (`CITYLINE_BUILD_DIR=.next-build`, yerli published CMS origin), compile/TypeScript/route generation/tracing exit0.
- PASS: Space Grotesk computed font və font-load yoxlaması; yüklənmiş şəkillərdə broken image yoxdur. Mobil menyu açılıb/bağlanıb.
- PASS: host runtime package import-ları; 336 locked/240 installed CMS host lisenziya inventarı və sayt132 locked/60 installed inventarı,0 review declarations. Optional digər platforma paketləri installed deyil.

Sübut şəkilləri `.cache/screenshots/` daxilindədir: `cityline-home-desktop.png`, `cms-published-price-32-75.png`, `site-cms-price-32-75.png`, `cityline-mobile-tariffs.png`, `cityline-business-desktop.png`. Şəkillərdə32.75 test mərhələsidir; cari qiymət30-a bərpa edilib. Son app/module snapshot130 source faylı və71 public source/asset hash-i saxlayır.

## Mobil menyu — 2026-10-17

Citynet nümunəsinə uyğun Cityline Header.tsx və modules/cityline/original.css yeniləndi: mobil/tablet üçün tünd, bulanıq fonlu native modal, ağ loqo, yaşıl təklif və ailə/biznes düymələri, fərqli istiqamət menyuları, tarif alt siyahısı, dil/telefon və tam enli kabinet keçidi. Telefon və kabinet ünvanı mövcud CMS settings-dən gəlir. Əlavə paket, DB dəyişikliyi və migrasiya yoxdur; geri dönüş həmin iki UI faylının əvvəlki versiyasıdır. DifCMS/DifIntel asılılığı yaranmayıb.

PASS: TypeScript və mövcud22 test; canlı browser-də390×844 AZ ailə/biznes,320×568 RU,1440×900 desktop, üfüqi daşma yoxdur. Ailə/biznes və RU keçidi modalı bağlayır; tarif siyahısı açılır, Escape/bağlama işləyir, fokus menyu düyməsinə qayıdır. Native modal fon səhifəsini interaksiyadan çıxarır; body scroll kilidi bağlananda və desktopa keçəndə bərpa olunur. Kabinet href-i real settings ünvanına uyğundur; xarici kabinetdə əməliyyat edilməyib. Şəkillər: `.cache/screenshots/cityline-mobile-menu.png`, `cityline-mobile-menu-business.png`. Yerli developer yoxlamasıdır; müstəqil QA deyil.

## Desktop header və banner ölçüsü — 2026-10-17

Ana səhifədə desktop (≥992px) header slayderin üzərindədir: ağ70% şəffaf fon və18px blur; sticky davranış qalır. Əsas menyu14px, tarif oxunun boşluğu azaldılıb, təkrarlanan telefon ikonu çıxarılıb (top bar telefonu qalır). AZ/RU/EN seçimi yerli inline SVG bayraqları olan native details dropdown-dur; Escape və kənara klik bağlayır, keçid cari səhifəni qoruyur. Daxili səhifələrdə header kontentin üstünü örtmür.

Desktop slayder sabit600/700px əvəzinə32:15 nisbətindədir; contain şəkli kəsmir. Mövcud şəkillər2560×1142 və1893×904 olduğundan kiçik fon zolaqları mümkündür. Renderer-in ümumi12px radiusu Cityline slayder selectoru ilə0 edilib; generic DifCMS dəyişikliyi yoxdur. RU/EN ana səhifə tərcümə xəbərdarlığı kompozisiyadan sonraya keçirilib ki, header ilə slayder arasına girməsin; fallback/noindex qaydaları saxlanılır. Mobil banner ölçüləndirməsi əvvəlki qaydada qalır, radiusu0-dır.

Dizayner üçün: desktop2560×1200px (32:15); alternativ1920×900px. Bütün slaydlar eyni nisbətdə, künclər düz, fon kənarlara qədər.2560px faylda yuxarı240px-də vacib mətn/üz yerləşdirməmək (header qatı), yanlarda120px təhlükəsiz boşluq saxlamaq. İlk slaydın başlığı sayt mətnidir; şəkilə təkrar yazılmamalıdır. Mobil üçün ayrıca1080×960px kompozisiya planlaşdırıla bilər; bu tapşırıqda ayrıca mobil media sahəsi əlavə edilməyib.

PASS: TypeScript və8 HTTP/SEO testi; brauzerdə1440px AZ,1024px RU,390px mobil, üfüqi daşma yoxdur. Computed desktop font14px, blur18px, contain və radius0; dropdown dil keçidi/Escape, mobil modal yoxlanıb. Sübut: `.cache/screenshots/cityline-desktop-blur-header.png`. Mövcud məlumatlar dəyişməyib; DB migrasiyası yoxdur.

## Yığcam top header — 2026-10-17

İstifadəçinin əlavə düzəlişi: desktop utility bar təxminən70px-dən44px-ə endirildi (13px mətn, yığcam düymələr). Desktop slider32:15-dən2:1-ə dəyişdi;1440px viewportda668px-dən712.5px-ə yüksəldi. Contain qalır; bannerlər kəsilmir, fərqli nisbət səbəbindən fon zolağı mümkündür. Yeni çərçivə üçün ideal dizayner exportu2560×1280px (alternativ1920×960), əvvəlki240px yuxarı təhlükəsiz zona qalır. Mobil qaydalar dəyişməyib. Browser ölçümü PASS: top44px, slider712.5px, document scrollWidth=clientWidth1425. Sübut `.cache/screenshots/cityline-compact-top-header.png`. CSS dəyişikliyidir, DB/migrasiya yoxdur; yeni avtomat test tələb olunmayıb.

## Müvəqqəti cover və əlavə100px — 2026-10-17

Son istifadəçi qərarı əvvəlki contain rejimini əvəz edir: desktop şəkillər cover, slayder hündürlüyü enin50%-i +100px-dir (aspect2:1 bazasına əlavə100px). CSS padding ilə responsive hesablanır;1440 viewport/1425 content width-da812.5px (clientHeight813). Browser PASS: cover aktiv, üfüqi daşma yoxdur; `.cache/screenshots/cityline-slider-cover-taller.png`. Mobil artıq cover idi, onun hündürlüyü dəyişməyib. CSS-only; DB/migrasiya yoxdur.

## Header75px — 2026-10-17

Son düzəliş: əsas header desktop/mobildə75px; desktop overlay margin-bottom -75px. Əlavə1px hündürlük yaratmamaq üçün overlay sərhədi inset shadow ilə əvəz edilib. Browser PASS: header75px, header/slider top44px, üfüqi daşma yoxdur. Sübut `.cache/screenshots/cityline-header-75px.png`. CSS-only, DB/migrasiya yoxdur; əvvəlki90/80px qeydlərini əvəz edir.

## Vahid sayt şrifti — 2026-10-17

İstifadəçi Segoe UI-ni əvəz etməyi istədi. Tarif səhifəsinin generic renderer məzmunu Segoe UI istifadə edirdi, header/kartlar isə Space Grotesk idi. Cityline-a məxsus `.original-site .page-renderer {font-family:inherit}` bütün public kompozisiyaları lokal Space Grotesk ilə uyğunlaşdırır; generic DifCMS şrifti dəyişdirilməyib və nüvə asılılığı yoxdur. Browser PASS: tarif H1/renderer/nav computed font Space Grotesk. Sübut `.cache/screenshots/cityline-tariffs-space-grotesk.png`. CSS-only, yeni paket/DB/migrasiya yoxdur.

## Bütün səhifələrdə scroll headeri — 2026-10-17

Header.tsx passive scroll listener ilə scrollY>44 olduqda cl-header-scrolled əlavə edir. Bütün public səhifələrdə, mobil daxil,70% ağ şəffaflıq,18px blur və yumşaq6px/24px kölgə tətbiq edilir. Yuxarı qayıdanda scroll sinfi silinir; ana səhifənin ilkin overlay üslubu qalır. Listener unmount-da silinir. PASS: TypeScript; tarif səhifəsində desktop scroll zamanı sticky top0/blur18/shadow, topa qayıdanda sinfin silinməsi, mobil scroll blur. Sübut `.cache/screenshots/cityline-header-scroll-shadow.png`. DB/migrasiya yoxdur.

## Tarif kartına fərdi qeyd — 2026-10-17

Ümumi “Müəyyən ərazilərdə internet sürəti200 Mbps-dən aşağı düşə bilər” mətni TariffCards-dan silindi. cityline.tariff host definition-a üç optional textarea əlavə olundu: cardNote(AZ), cardNoteRu, cardNoteEn; hər biri maksimum2000 simvol, string/null/undefined qəbul edilir. Mövcud Şərt/GPON mətni ayrıca qalır. Tariff model/field siyahısı və public/CMS preview projection-ları mövcud payload spread vasitəsilə qeydləri saxlayır. Aktiv TV paketinin qeydi varsa o, yoxdursa baza internet kartının qeydi göstərilir; hər rekordda RU/EN boşdursa onun AZ qeydi əsasdır. Boş/whitespace qeyd heç bir element yaratmır. React plain text kimi render edir. Generic DifCMS dəyişikliyi tələb olunmadı.

PASS: TypeScript;24 unit/integration (yeni note fallback/validation testləri daxil);8 HTTP/SEO. CMS UI-də Internet200 kartına orijinal xəbərdarlıq sınaq üçün yazıldı, save+publish edildi; public DOM-da yalnız həmin kartda1 qeyd və0 ümumi qeyd göründü. TV keçidində baza qeydi qaldı. Sonra CMS-də qeyd boşaldılıb save+publish edildi: public0 fərdi/0 ümumi qeyd, qiymət25AZN. Sınaq qeydi saxlanılmayıb; mövcud GPON şərtləri dəyişməyib. Sahələr bütün6 real internet/TV tarif rekordunda mövcuddur; Biznes internet CTA kartı ayrıca tarif rekordu deyil.

DB schema migrasiyası/reseed yoxdur; optional JSON payload sahələridir, CMS API4201 mövcud DB-ni qoruyaraq yeni definition ilə restart edildi. Cari yerli API terminal session57446-dır. Restartın ilk sandbox cəhdi esbuild spawn EPERM verdi; təsdiqlənmiş escalation ilə bərpa edilib. Şəkillər `.cache/screenshots/cms-tariff-card-note-fields.png`, `cityline-tariffs-no-global-note.png`.

## Daxili səhifələrdə CMS hero şəkilləri — 2026-10-18

İstifadəçinin tələbi: ana səhifə istisna olmaqla bütün səhifələrin hero hissəsinə şəkil əlavə et və CMS-dən idarə et. Generic imkan daimi layihə yönləndirmə icazəsi ilə DifCMS sessiyasına göndərildi. Sahib sessiya core hero v1-ə optional props.image və localized imageAlt əlavə etdi; Cityline-a xas asset/font/CSS həmin depoya keçməyib. Dörd0.1.2 paketi sahibin `.cache/releases/0.1.2` arxivlərindən SHA256/SHA512 yoxlanaraq `vendor/difcms/0.1.2`-yə kopyalandı. Root və app manifest/lockfile npm install ilə uyğunlaşdırıldı; root online install və app offline install PASS. Sibling source import və node_modules kopyası yoxdur. Köhnə0.1.1 arxivləri saxlanır; GitHub push/release/deploy edilməyib.

Cityline hero-images.ts mövcud media kitabxanasından ilkin seçim edir: kampaniyanın öz şəkli, IPTV/TV üçün iptv.webp, digər səhifələr üçün yerli internet/ofis şəkilləri. Runtime fallback yoxdur: seçilmiş şəkillər birbaşa CMS builder JSON-una yazılır; admin siləndə yenidən avtomatik çıxmır. Desktopda mətn/şəkil iki sütun,767px-dən aşağı bir sütundur; şəkillər contain və təbii nisbətlədir, mövcud kampaniya mətnləri kəsilmir. primary image hero-da göstərilirsə məqalənin altında təkrarlanmır; mövcud gallery JSON-u qorunur. Yeni fayl upload imkanına dair iddia yoxdur.

`apps/cityline/scripts/apply-hero-images.ts` əvvəl bütün19 rekordda draft/public uyğunluğu və ETag yoxlayır, sonra əvvəlki/planned JSON-u ignored `.cache/hero-images/before-*.json`-a saxlayıb yalnız boş hero şəkil sahələrini əlavə edir. --apply olmadan dry run; heroImagesRevision marker-i təkrar icrada adminin sonrakı dəyişikliklərini qoruyur. Ana səhifə, başlıqlar və6 tarif qiyməti son yoxlamada eynidir. Fresh-install seed-ləri də eyni seçimləri alır.

DB SQL schema dəyişməyib. Əvvəl API-dən installation identity capture edildi; API dayandırıldı, PGlite surəti saxlandı, sahibin guarded operatoru0.1.1→0.1.2 core metadata və audit upgrade etdi. Ehtiyat baza ayrıca açıldı: əvvəlki0.1.1 versiyası, eyni installation və31 entry PASS; canlı bazaya restore edilməyib. Recovery üçün köhnə paketlər + həmin snapshot uyğundur; kontent rollback üçün19 əvvəlki entry JSON-u var. Backup/prod restore qəbulunu bu lokal yoxlama ilə qarışdırma.

PASS:26 unit/integration;9 HTTP/SEO (bütün19 səhifədə hero image,1 H1, home slider, SSR/noindex və404); TypeScript; CMS production build (SPA use-client xəbərdarlığı qalır); Next production build ayrıca.next-build-də compile/TypeScript/routes/tracing exit0; lisenziya review0 (root224 locked/155 installed, app132/60). Köhnə Next/Vite cache-ləri yeni props-u tanımadığı üçün yalnız Cityline5473 və5274 serverləri restart/re-optimize edildi. Restart/HMR zamanı ilkin HTTP xətaları son sabit9/9 suite ilə həll olundu.

PASS:CMS UI → Xidmətlər səhifəsi → Başlıq → Şəkil ünvanı / Şəkil təsviri. Şəkli boşaltma canlı preview-dan çıxardı; features.webp ilə əvəz edib save saytı dəyişmədi; publish saytda yeni şəkli göstərdi. Sonra ilkin slide-1.jpeg CMS UI ilə bərpa/saxla/yayımla edildi. Public payload-lar19 planned dəyişikliklə eynidir. Desktop1440 və mobil390 (client375) şəkil yüklənməsi, tək sütun və daşmasız görünüş PASS. Sübutlar: `cityline-inner-hero-desktop.png`, `cityline-inner-hero-mobile.png`, `cms-inner-hero-image-controls.png`.

Cari runtime session-lar: CMS API68446, CMS Vite58460, Next19034. Yeni browser nəticəsi tab19, hero CMS redaktoru tab18; köhnə tab15 debugger synchronization problemi verdi, yeni tablar işləyir. DifCMS sahib nəticəsi121/121 source test + təmiz starter npm ci/build/4 test PASS/READY-dir; ayrıca handoff DifCMS docs/CITYLINE-CONSUMER-HANDOFF.md-dədir.

## Məhdudiyyətlər və növbəti iş

Son0.1.5/dinamik slayder və800px desktop qərarı [10 təhvilində](10-cityline-dynamic-slider.md)-dir. Əvvəlki50%+100px qaydası və dörd sabit slot təsviri artıq cari deyil; mövcud4 şəkil/alt saxlanıb.

2026-10-18 yeniləmə: upload/mediateka artıq yerli DifCMS0.1.4 ilə tətbiq və test olunub; aşağıdakı no-upload qeydi tarixi vəziyyətdir. [09 media təhvili](09-cityline-media-integration.md) versiya/migration/test/sınaq faylları və həll olunmuş refresh regression-unu göstərir. Hero və bütün31 kontent qorunub.

Clean npm install **PASS deyil**. Lokal offline cache React metadata/set-cookie-parser məlumatını vermədi. Əvvəlki pinned third-party paketləri Cityline-ın öz node_modules-una fiziki kopyalandı, DifCMS nüvəsi isə hash-i yoxlanmış arxivlərdən açıldı. Lockfile köhnə exact third-party lock qeydləri və yeni arxiv integrity/manifest-lərindən uyğunlaşdırılıb; təmiz mühitdə npm ci ilə reconciliation və build staging qapısı qalır. Node_modules, DB, .env, access və build output source/Git artefaktı deyil.

Production Plesk PostgreSQL/HTTPS/deploy, real SMTP/leads, media upload, chatbot və müstəqil QA bu buraxılışda yoxlanmayıb. Onlayn ödəniş üçün real keçid təsdiqi gözlənilir; təsdiqlənməyən keçid deaktivdir. RU/EN şirkət tərcümələri təsdiqlənənədək AZ fallback və mövcud SEO qoruması saxlanılır.

Sonrakı Cityline tapşırığı generic DifCMS/DifIntel işi tələb edərsə sahib sessiyaya icra üçün yönləndir. Köhnə generic surətlərdə patch etmə. Production zamanı development DB-ni avtomatik kopyalayıb migration tamamlandı demə; ayrıca staging import, migration/backup və restore yoxlaması lazımdır.
