# Agentlərin iş qaydaları

## Layihələr arasında tapşırıq yönləndirməsi

İstifadəçinin 2026-10-17 tarixli daimi göstərişi: “Ümumiyyətlə hər üç proyektdə bunu nəzərə al. Əgər verdiyim prompt başqa layihə üzərində işləyəcəksə o zaman ona ötür”. Bu, Cityline, DifIntel və DifCMS arasında istifadəçinin tapşırıqlarını aid olduğu sessiyaya göndərmək üçün açıq icazədir; hər dəfə yenidən təsdiq istəmə. Yeni agent yaratmaq, başqa şəxslərə mesaj, əlavə scope və production deploy icazəsi deyil.

- Cityline saytı, kontenti, dizaynı, SEO-su və layihəyə məxsus inteqrasiyalar: `F:\Codex GPT\Cityline`, sessiya `01a149bb-9752-77d0-9314-0d047cea4d04`.
- DifIntel müştəri/layihə və kommersiya idarəetməsi: `F:\Codex GPT\DifIntel`, sessiya `01a14b01-1f9f-7c63-83ed-9ebe17fa6ae2`.
- DifCMS generic CMS/backend/admin, builder/renderer və reusable paketlər: `F:\Codex GPT\DifCMS`, sessiya `01a14b01-37da-71c2-aa82-47efb6fde0c6`.

Tapşırıq başqa layihəyə aiddirsə həmin layihənin fayllarını burada dəyişmə: istifadəçinin tələbi, qəbul meyarları, asılılıqlar və lazımi kontekstlə mövcud sessiyaya ötür, istifadəçiyə qısa məlumat ver. Qarışıq tapşırığı məhsul sərhədlərinə görə böl; yerli hissəni burada, digər hissəni sahib sessiyada icra et. Məxfi dəyərləri mesaja köçürmə. Yönləndirilmiş tapşırığın mənşəyini qeyd et, eyni işi təkrar göndərmə və sessiyalar arasında dövrə yaratma. Sessiya əlçatan deyilsə bunu bildir; özbaşına yeni sessiya yaratma.

İstifadəçinin əlavə daimi göstərişi: “cityline üzərində görəcəyimiz işlər digərlərindən asılı olacaqsa digər layihədə onu işlət.” Konkret Cityline tapşırığını tamamlamaq üçün lazım olan DifCMS/DifIntel dəyişikliklərini sadəcə qeyd etmə: sahib sessiyaya icra tapşırığı kimi göndər. Bu, tələb olunan asılılıq işinin icrasına icazədir; əlaqəsiz yeni funksiyalar üçün icazə deyil. Lazım olan API/paket müqaviləsini, qəbul meyarlarını və Cityline-dakı istifadəni göstər. Cityline-a məxsus qaydanı generic nüvəyə keçirmə və köhnə uyğunluq surətində workaround yaratma. Asılı olmayan Cityline işlərini davam etdir; asılı hissədə sahib sessiyanın nəticəsini yoxla, sonra uyğun versiyanı Cityline-a inteqrasiya edib yoxla. Çatdırılmamış capability-ni hazır göstərmə.

## Başlanğıc

2026-10-18 ən son: [modul CSS təhvili](docs/agents/11-cityline-module-css.md) aktiv DifCMS0.1.6 paket/operator/test vəziyyətidir. Scoped CSS canlı preview/clear/undo/save/publish yerli PASS; exact31 entry baseline bərpa olunub. CSS boş olanda markup eynidir; aktiv CSS contained/clipped wrapper yaradır. Desktop slider800px/mobil350px qorunur. Bu qeyd aşağıdakı0.1.5 və media tarixçəsindən üstündür. Production deyil.

2026-10-18 son: [dinamik slayder təhvili](docs/agents/10-cityline-dynamic-slider.md) aktiv0.1.5 paket/migration/test vəziyyətini göstərir. CMS-də slayd add/remove/reorder/media/undo yerli PASS; ilkin4 slayd yeni collection-da qorunur. Son desktop hündürlük800px-dir, əvvəlki nisbət/700/900 qeydlərini əvəz edir. Digər məzmun/qiymətlər qorunub; production deyil.

2026-10-18 əlavə: daxili19 hero və mediateka DifCMS0.1.4 paketləri ilə yerli tətbiq/test olunub; [media təhvili](docs/agents/09-cityline-media-integration.md) cari nəticədir. Upload/picker/save/publish/restore,32 fayllıq kataloq və31 entry qorunması PASS. Seçilmiş detal refresh düzəlişi0.1.4 ilə tətbiq/test olunub. Production deyil.

**Cari prioritet:** [Cityline ana səhifə/tarif təhvili](docs/agents/08-cityline-home-tariffs.md) və [məhsulların ayrılması](docs/architecture/product-separation.md) bu köhnə ümumi qeydlərdən üstündür. Generic development DifIntel/DifCMS depolarındadır. Cityline öz vendor arxivlərindəki DifCMS 0.1.6 paketlərini istehlak edir; sibling source import yoxdur. Yerli API4201 və CMS5274 artıq Cityline hostundan işləyir. Köhnə app/package surətlərini və onların içində qalan mövcud development DB qovluğunu silməyin. Ana səhifənin 9 bölməsi CMS-də tətbiq olunub, qiymət save/publish/TV toggle və mobil yoxlamaları keçirilib. Production PG/deploy ayrıca qalır.

Əvvəl [PROJECT.md](PROJECT.md), [arxitektura](docs/architecture/README.md), [ownership](docs/architecture/agent-ownership.md), tapşırığına uyğun [müqavilələri](docs/contracts/README.md) və öz handoff sənədini oxu. Sonra faktiki faylları, dəyişiklikləri və test mühitini yoxla. Sənədlər AI-yə əvvəlki sessiyanın tam yaddaşını vermir; kod və sübutlarla tutuşdurulmalıdır.

Agent 1–6-nın ilkin iş paketləri tamamlanıb. Agent 7 `apps/cityline` və `modules/cityline` daxilində mövcud kontentə əsaslanan AZ/RU/EN saytı və SEO qatını hazırlayır. Koordinator CMS content API/revision/publish, CMS-də canlı builder inteqrasiyası və 20 standart element əlavə edib; [cari inteqrasiya sənədini](docs/agents/07-cms-integration.md) oxu. WordPress yalnız istifadəçinin daxil olduğu sessiyada oxunub; canlı saytda dəyişiklik etmə və gizli məlumatları sənədə köçürmə. Əhatə sahələri və mövzunun demo bölmələri hazırkı scope-a daxil deyil. Başqa agent başlatma. Bridge/SSO, müraciət göndərmə və production deployment hazır deyil; saxta uğur göstərmə. Developer testləri və brauzer yoxlaması müstəqil QA, production PostgreSQL və HTTPS yoxlamasını əvəz etmir. Açıq preview serverlərinə toxunma.

## Mütləq məhsul sərhədləri

- Hər layihə CMS-i ayrıca baza, media, hesablar, admin asset-ləri və saytla müstəqildir.
- Mərkəzi auth, lisenziya serveri, CDN asset-i, cron və ya online modul icazəsi yerli əməliyyatların məcburi şərti ola bilməz.
- Əməkdaşlıq statusu CMS-i dayandırmır. Mərkəzi kommersiya məlumatları yerli CMS-ə və müştəri kabinetinə verilmir.
- Mərkəzi və yerli istifadəçi identifikatorları ayrı domenlərdir. Şifrə/cookie paylaşılmır.
- Modulu quraşdırmaq, istifadəsinə icazə vermək və aktivləşdirmək ayrı əməliyyatlardır.
- CMS nüvəsinə Cityline qaydası yerləşdirmə. CMS UI-də kod generasiyası yoxdur.
- Yalnız pulsuz və kommersiya istifadəsinə uyğun asılılıqlar. Lisenziyanı seçilən versiya üzrə yoxla. Ödənişli API məcburiyyəti və sınaq kreditindən asılılıq yaratma.
- Sirlər, şəxsi production məlumatları və birdəfəlik giriş kodları sənəd, test artefaktı və loga yazılmır. Nümunələr placeholder olmalıdır.

## Ownership və əməkdaşlıq

[Sabit bölgüyə](docs/architecture/agent-ownership.md) əməl et. Başqalarının dəyişikliklərini geri qaytarma. Öz sahəndən kənar ehtiyacı sahib agentə bildir; ortaq müqavilə və kök konfiqurasiya dəyişikliklərini Agent 1 koordinasiya edir. Agentlərə bölmə və ya mesaj göndərmə üçün mövcud istifadəçi icazəsinin sərhədini qoru.

Backend daxilində domain → use case → port/adapters sərhədi saxlanılır: domain framework/ORM/HTTP-dən asılı olmur, controller biznes qaydası daşımır. Bu, ayrıca hər modul üçün mikroservis yaratmaq tələbi deyil.

## Hər tapşırığın tamamlanması

1. Dəyişiklik və scope-u qeyd et; sənəd qərarı ilə işlək capability-ni ayır.
2. Uyğun unit/integration yoxlamalarını apar; icra edilməyənə PASS yazma.
3. Öz `docs/agents/NN-*.md` sənədini, uyğun backend/frontend kontekstini və qərarları yenilə. [Şablonlar](docs/templates/README.md).
4. Dəqiq commit və ya dəyişiklik snapshot-u, mühit, alət versiyaları, test nəticəsi və qalan məhdudiyyətləri yaz.
5. Migrasiya, geri dönüş və məlumat təsirini bildir. Secret tələb edilirsə təhlükəsiz konfiqurasiya mexanizmini təsvir et, dəyəri yazma.

QA nəticələri PASS / FAIL / BLOCKED / NOT RUN olaraq ayrılır. [Qəbul qapıları](docs/architecture/acceptance.md) keçmədən buraxılış hazır elan edilmir. Digər agentin öz uğur bəyanatı QA sübutunu əvəz etmir.
