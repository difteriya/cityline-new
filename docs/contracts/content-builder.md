# Kontent, media və builder müqaviləsi

## Kontent tipi və revision

Kodda qeydiyyat: stabil `typeKey`, `schemaVersion`, field definitions, localized sahələr, validation, admin list/form config, permissions və migration ref. Schema arbitrary CMS UI kodu ilə yaradılmır. Modul silinməsi mövcud kontenti avtomatik silmir.

Entry sabit `entryId` daşıyır. Revision immutable snapshot-dur: `revisionId`, `entryId`, `schemaVersion`, `version`, `createdAt`, `actorId`, structured payload, locale states. Published entry üçün pointer ayrıdır. Qaralama düzəlişi published API-yə düşmür.

Publish əməliyyatı expected draft version/revision, validation və installation uyğunluğunu yoxlayır; transaction daxilində publication pointer və outbox yazır. Preview token konkret revision/installation-a bağlı, read-only, qısaömürlüdür; public cache-ə girmir və loglanmır. Default preview TTL 15 dəqiqədir; implementasiyada təsdiqlənəcək.

**Restore** əvvəlki immutable revision-dan yeni draft yaradır; canlı kontenti özü dəyişmir. Yenidən publish açıq əməliyyatdır. **Unpublish** public pointer-i çıxarır, kontent tarixini silmir. Referens edilən kontenti unpublish etməzdən əvvəl istifadə yerləri yoxlanır.

## Canlı strukturlaşdırılmış məlumat

Səhifədə tariflər stabil `tariffId` referensi ilə göstərilir. Sayt published tarif revision-unu oxuyur; page revision-a qiymət surəti yazılmır. Köhnə page revision-a qayıtmaq köhnə tarifi avtomatik geri gətirmir. Tarif rollback-i həmin tariff revision-dan draft + publish tələb edir və bütün istehlakçılara təsir edir.

İlk versiyada çox entry üzrə atomik release bundle yoxdur. Kampaniya/tarif/səhifə birgə dəyişirsə publish ardıcıllığı və uyğunluq QA checklist ilə təsdiqlənir. Renderer çıxışına page və structured-data dependency version-ları daxil edilir; cache key/invalidation bunları nəzərə alır. Köhnə tarif cache-i yenidən aktual kimi təqdim edilmir.

## Dillər və SEO

Structure ortaqdır; localized field map `az/ru/en` dəyərləri saxlayır. Missing/null fallback deməkdir; açıq boş string yalnız schema icazə verirsə qəsdən boşdur. AZ mənbə tələb olunan sahələrdə publish validation-dan keçməlidir. Şəkil referensi və alt mətni də lokallaşdırıla bilər. Field fallback heç vaxt tərcümə sahəsinə kopyalanaraq yazılmır.

Locale status `ready` olmaq üçün tələb olunan sahələrin gerçek tərcüməsi və admin təsdiqi lazımdır. AZ source revision dəyişdikdə digər dillər `needs_review` ola bilər; tərcümə silinmir. V1 konservativ SEO defaultu: hazır olmayan locale route istifadəçiyə fallback göstərə bilər, lakin `noindex,follow`, canonical AZ ekvivalenti; sitemap/hreflang-da həmin locale verilmir. Ready locale öz canonical-ına malikdir, yalnız hazır ekvivalentlər hreflang-da olur. Texniki qüsuru noindex-ə sığınaraq gizlətmək deyil; mixed-language canonical davranışı Agent 7/QA tərəfindən yoxlanacaq.

## Builder schema v1

Page payload: `builderSchemaVersion`, `pageId`, `sections[]`. Hər section: stabil `id`, `type`, `componentVersion`, `props`, `localizedProps`, `visibility`, `dataBindings`. V1-də section list düz sıralıdır; nested container implementasiyası daxil deyil.

- ID reorder və tərcümədə dəyişmir; duplicate yeni ID yaradır.
- `props` ortaq struktur/təhlükəsiz design token-lər, `localizedProps` yalnız localizable sahələrdir.
- `dataBindings` typed local refs-dir; arbitrary SQL, JS, fetch URL və ya secret daşımır.
- Component manifest props schema, editor controls, renderer ref, migrations və supported versions verir. Component naməlumdursa editor diaqnostika göstərir; required naməlum renderer ilə publish bloklanır.
- JSON migrasiyası deterministik, testli və backup-lıdır; yalnız schema nömrəsini dəyişmək migrasiya deyil.
- Shared section öz revision/ref-i ilə istifadə olunur; dəyişikliyin hansı səhifələrə təsir etdiyi göstərilir.
- Rich text Lexical JSON-dur; public HTML sanitization ilə çıxır, arbitrary script icrası yoxdur.
- Renderer editor bundle-dan ayrıdır. Responsive gizlətmə həssas kontent üçün icazə nəzarəti deyil.

## Media

Hər faylda `visibility=private|public` explicitdir. Müqavilələr və lead faylları default private, authorization ilə stream/download edilir; predictable public path kifayət deyil. Upload MIME/sig, size və path yoxlanır; təhlükəli SVG/HTML default qəbul edilmir. Sharp ilə public variants ayrılır, storageKey istifadəçi fayl adı deyil.

Draft media public qovluğa avtomatik düşmür. Publish-də seçilmiş uyğun variant public edilir, auth-suz URL-nin paylaşılmış ola biləcəyi nəzərə alınır. Unpublish private orijinalı qoruyur, public variant/cache/CDN ləğvi ayrıca outbox işidir; artıq endirilmiş nüsxələrin geri götürülməsinə zəmanət yoxdur. Yetim media təmizliyi referens yoxlaması və retention ilə işləyir.
