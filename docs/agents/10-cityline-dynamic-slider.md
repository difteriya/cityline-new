# Dinamik slayd siyahısı

updatedAt:2026-10-18 · owner:Cityline · status: yerli PASS, DifCMS0.1.5 inteqrasiya edilib. Production deyil. Snapshot apps/cityline/SOURCE-SNAPSHOT.json; aşağıdakı erkən hazırlıq qeydləri tarixidir.

## Yekun tətbiq və qəbul

- Dörd0.1.5 tarball vendor/difcms/0.1.5-ə kopyalanıb SHA256/SHA512 yoxlanıb; root və app offline npm install PASS. Sibling source import, generic surətdə patch, yeni dependency yoxdur. Hazır paket/core versiyası0.1.5-dir.
- API bağlanıb tam database-before-0.1.5-20261018013217 və uploads-before-0.1.5-20261018013217 backup-ları .cache/dynamic-slider altında tamamlandı. Sahib explicit0.1.4→0.1.5 operatoru changed:true/ready:true verdi. SQL/migration dəyişməyib; üç migration qalır. Bootstrap/reseed yoxdur. API49074, CMS88589, Next62744 yerli terminal session-larıdır; hər davamda faktiki portu yoxla.
- Home manifest slides repeater0..20; item image required/media picker, alt locale üzrədir. Köhnə image1..4/alt1..4 hidden optional controls olduğuna görə import/restore qəbul edilir. Public və preview generic readRepeatableItems/resolveRepeatableField helper-lərindən istifadə edir. ID ilə active slide reorder-də saxlanır, silinən active item ilk slayda qayıdır.
- apply-dynamic-slider.ts əvvəl dry-run PASS (Windows/tsx abrupt process.exit xəta verirdi, main() return ilə düzəldi; təkrar dry-run exit0). --apply ETag, draft/public uyğunluğu və əvvəlki JSON backup ilə4 slaydı native collection-a çevirdi,9 bölməni saxladı. Köhnə slot/alt sahələri yeni JSON-da çıxarılır, locale ID-map-a çevrilir. Default fresh seed də eyni formata keçib. --verify home draft/public-in tam migrated baseline ilə eyniliyini və digər30 publication-un dəyişmədiyini təsdiqlədi.
- Real CMS:5-ci slayd əlavə/media upload JPEG seç/AZ alt yaz; RU və EN alt yaz; keyboard Space→ArrowUp→Space ilə5→4. RU alt4-cü yerə eyni ID ilə gəldi. Geri al reorder və iki test tərcüməsini bərpa etdi. Sonra actual pointer drag [354,576]→[354,198]5→4 PASS. Sil→undo item/alt/URL-ni qaytardı. Save public4 saxladı; publish public5 və dəqiq [slide1,slide2,slide3,upload,slide4] SSR sırasını verdi,1H1 qaldı.
- Sınaq slaydı CMS-dən silinib save/publish edildi; ilkin4 slayd yeni formatda saxlanılıb. Bütün4 item draftda silinəndə preview0img/1H1; bir undo1img/nav0; üç undo4 item-i qaytardı. Bu0/1 preview sınağı public-ə yayımlanmadı. Son public4 image loaded:true. Başqa kontent/qiymət/locale approval dəyişməyib; sınaqlar revision/history əlavə edir, yeni media upload yoxdur.
- Son istifadəçi ölçü qərarı800px-dir: desktop≥992px .cl-slider height800px, padding-top0, cover; əvvəlki50%+100px və aralıq700/900 sınaqlarını əvəz edir. Browser1440 (content1425): height800/4image/loaded PASS. Mobil390: height350, horizontal overflowfalse; responsive override reset edildi.

| Yoxlama | Nəticə |
|---|---|
| Cityline unit/SSR/integration | PASS36/36; legacy validation, stable ID,6slides, explicit empty, locale identity, max20 və duplicate-ID reject daxil |
| Public HTTP/SEO | PASS9/9 |
| Media HTTP | PASS4/4 |
| TypeScript, CMS build, Next build | PASS; Next ayrı.next-build. Son800px CSS browser-də yoxlanıb, əvvəlki build-dən sonra yalnız ölçü CSS-i və test əlavəsi dəyişib |
| Data audit | PASS home migrated baseline + other30 unchanged |
| License inventory | root224 locked/155 installed/15 direct; app132/60/10; review0 |
| Generic sahib təhvili | PASS151 source test, build, clean-origin upgrade6 test/operator; fresh0.1.5 empty npm ci deyil |
| Production PG/HTTPS/deploy, müstəqil QA | NOT RUN |

Sübut .cache/screenshots/cityline-slider-800px.png. Browser köhnə tabı restartda xəta səhifəsinə düşdü; policy blokundan sonra insan özü Codex daxilində açdı və yoxlama davam etdi. Public viewport üçün ayrıca görünən nəticə tab10, CMS tab9. Başqa browser səthi ilə blok keçilmədi.

Rollback: əvvəl writer-ləri dayandır, uyğun əvvəlki host source/paketlərlə qapalı0.1.4 DB və media backup-u birlikdə bərpa et. Tək core metadata versiyasını əl ilə azaltma. Kontent rollback-i üçün .cache/dynamic-slider/before-*.json saxlanır; əvvəlki scalar snapshot public legacy resolver ilə görünür, CMS siyahısı üçün explicit conversion yenə tələb olunur. Production restore sınağı NOT RUN. Bu işdə GitHub push/release/deploy yoxdur.

## Tarixi hazırlıq

İnsanın tələbi: CMS-dən yeni slayd əlavə etmək, silmək və sırasını dəyişmək. Mövcud4 slayd, şəkil URL-ləri, AZ/RU/EN alt mətnləri və ana səhifənin9 bölməsi qorunmalıdır. Mediateka hər item-də işləməlidir. Draft/publish sərhədi qalır; sınaq dəyişiklikləri bərpa olunacaq.

Generic siyahı control-u, drag/keyboard reorder, add/remove, media picker, stable ID, locale data, validator/undo/JSON/import və release/operator sahibi DifCMS-dir. Cityline manifest, renderer, compatible legacy resolver, guarded local content migration və real qəbul sahibi bu sessiyadır. Köhnə generic surətlərdə workaround edilmir. Erkən storage müqaviləsi gələndən sonra host ona uyğun qurulacaq.

Erkən0.1.5 müqaviləsi alındı: props.slides native array [{id:UUID,image}], localizedProps.az/ru/en.slides JSON ID-map {UUID:{alt}}. min0/max20, item image required; empty[] legacy-ni diriltmir. Köhnə image1..4/alt1..4 optional hidden controls ilə validate/import/restore olunur. Cityline slider.ts bu formata və bütün locale/explicit boş alt qaydasına uyğun resolver/guarded conversion hazırlayıb. Conversion köhnə keys-i yeni məzmunda çıxarır, köhnə revision-lar legacy oxuna bilir. Seed/manifest və mövcud DB-yə keçid yalnız verified0.1.5 paketindən sonra aktivləşəcək.35 unit (real SSR0/1, alt identity,6slides, idempotence daxil) PASS; TSX test loader mövcud esbuild ilə işləyir, yeni dependency yoxdur. SQL dəyişməyəcək, metadata helper explicitdir. apply-dynamic-slider.ts dry-run/apply/verify + ETag/public-draft guard/backup hazırlığı var; hələ tətbiq edilməyib.

Cityline ilkin işi: slider.ts legacy4 source-dan təhlükəsiz URL-ləri və locale alt fallback-u oxuyur; stable identity saxlayır. HomeSlider active identity ilə reorder-də eyni item-i göstərir; silinən item üçün ilk slayda qayıdır. Boş siyahıda başlıq qalır,1 slaydda nav/timer yoxdur.32 unit və TypeScript PASS, yeni collection/qəbul hələ NOT RUN.

Qəbul: mövcud4→5ci add/media→reorder→remove→undo→save→publish→saytda eyni sıra;0/1/çoxlu halları, lokalizə alt identity, əvvəlki JSON-un uyğunluğu, məzmunun bərpası və qiymət/başqa bölmələrin qorunması. Təməl CMS0.1.4, SQL0003; yeni release hələ istehlak edilməyib.

Yönləndirilmiş gələcək hosting qərarı (DifIntel sessiyasından,2026-10-18): CMS Cityline-ın öz hostingində və Cityline subdomenində yerləşdiriləcək; dəqiq ad seçilməyib. İndi deploy yoxdur. DifIntel VPS planı ayrıdır. Bu slayder tapşırığı hosting development-i açmır.
