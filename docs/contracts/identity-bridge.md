# Platforma–CMS giriş müqaviləsi v1

Status: protokol qərarı və implementasiya tələbi; təhlükəsizliyi runtime testləri ilə hələ təsdiqlənməyib. Better Auth sessiyalarını dəstəkləyən adapter/provenance imkanları Agent 9 və auth agentləri tərəfindən ilkin spike-da yoxlanmalıdır. Şifrə, cookie və uzunömürlü bearer token paylaşılmır.

## Etibar və mapping

Hər CMS sabit `installationId` və yerli project binding saxlayır. Platforma issuer origin-i və CMS audience-i quraşdırma zamanı explicit təsdiqlənir. Default asymmetric Ed25519 signing; kitabxana/Node uyğunluğu yoxlanacaq. Header `kid/alg` allowlist ilə yoxlanır; `none`, arbitrary JWK URL və incoming URL-dən key fetch yoxdur. TLS məcburidir; development istisnası yalnız loopback konfiqurasiyasıdır.

Mapping açarı `(issuer, platformSubject, installationId)` → `localUserId` və local capability grant-dır. Email uyğunluğu hesab bağlamaq üçün kifayət deyil. Mapping-i yerli səlahiyyətli admin təsdiqləyir; inactive/olmayan hesab üçün launch rədd edilir. İlk versiyada unknown subject üçün avtomatik JIT admin yaradılmır. Platforma superadmininin də yerli mapping-i olmalıdır.

## Pairing və depairing

1. Yerli admin artıq mövcud müstəqil hesabla daxil olur, pairing sorğusunu yaradır. Sorğu installation, gözlənilən platform origin, local public key fingerprint və 10 dəqiqəlik birdəfəlik challenge daşıyır; secret loglanmır.
2. Platforma superadmini sorğunu layihəyə bağlayır, CMS origin/fingerprint-i təsdiqləyir. CMS admini də platform key fingerprint və bound project/customer referensini təsdiqləyir. Arbitrary remote URL automatic fetch edilmir.
3. Challenge hər iki tərəfdə consume olunur, `integrationId`, public keys, approved origins, protocol major və `trustEpoch` saxlanır. Yerli identity mapping-lər ayrıca təsdiq edilir.
4. Key rotation əvvəlki etibarlı key ilə authenticated olur və ya yeni manual pairing tələb edir; yeni key göndərən hər sorğu özünü təsdiqləyə bilməz.

Depair CMS-də etibarı disabled edir, epoch artırır və həmin integration-dan yaranmış bütün bridge sessiyalarını dərhal invalid edir. Yerli hesab, kontent, accepted module grants və password sessiyaları avtomatik silinmir. Platformada connection revoke yeni launch-u dərhal rədd edir; yerli tərəfə signed revocation işi göndərilir. Offline tərəfdə çatdırılma gecikməsi gizlədilmir.

## Brauzer launch axını

1. Platformada istifadəçi layihəni seçir. Platforma serveri active session və project membership yoxlayır; yalnız registered CMS-in sabit `/bridge/begin` ünvanına naviqasiya verir. İstifadəçi-controlled redirect URL qəbul edilmir.
2. CMS begin öz konfiqurasiyasından integration seçir; yerli login transaction yaradır: güclü random state/nonce, transactionId, issuedAt, expiresAt (maksimum 60 saniyə), exact fixed callback. State hash serverdə saxlanır. Secure, HttpOnly browser-bound state cookie-sinin cross-site POST davranışı və SameSite seçimi real brauzerdə yoxlanır; default callback üçün qısamüddətli `SameSite=None; Secure` correlation cookie, sessiya cookie-sindən ayrıdır.
3. CMS authenticated backchannel ilə transaction-i platformada qeyd edir. Mesaj installation/audience, integration/epoch, nonce hash və expiry-yə bağlıdır. Platforma yalnız qeyd edilmiş origin-ə bağlı sorğunu qəbul edir. CMS user-agent sorğusunu authority kimi qəbul etmir.
4. Brauzer platformanın sabit authorize route-una keçir. Platforma öz sessiyası, transaction, project binding və istifadəçinin indiki icazəsini yenidən yoxlayır. Local CMS-in tələb etdiyi subject mapping-in olmasına özü zəmanət vermir; hədəf yoxlayacaq.
5. Platforma kriptoqrafik random, birdəfəlik opaque code yaradır, hash saxlayır və approved callback-ə auto-submit POST edir. Code transaction, subject, issuer, audience, epoch, issued/expiry-yə bağlıdır. Code URL/query, analytics, log və referrer-ə düşmür; callback `Cache-Control: no-store` və `Referrer-Policy: no-referrer` istifadə edir.
6. CMS callback cookie + serverdəki state/transaction/expiry uyğunluğunu yoxlayır, code-u authenticated backchannel exchange ilə platformaya verir. Platforma code-u atomik consume edir; yanlış audience/installation/epoch/transaction rədd edilir. Exchange network nəticəsi naməlumdursa code təkrar istifadəsi uğur kimi qəbul edilmir; yeni launch başlanır.
7. Exchange signed assertion qaytarır: `iss, aud, sub, integrationId, installationId, projectId, transactionId, nonceHash, jti, iat, exp, trustEpoch`. `nonceHash` CMS-dəki orijinal random nonce-un hash-i ilə müqayisə edilir; platformada orijinal nonce saxlanmır. Max assertion ömrü 60 saniyə, clock skew maksimum 30 saniyə. CMS key/claims, öz transaction-ı, active trust, local mapping/user/grant və replay marker-i yoxlayır.
8. CMS atomik consume-dan sonra server-generated yeni yerli Better Auth sessiyası yaradır; incoming session ID-ni reuse etmir. `source=bridge`, issuer/subject/integration/epoch/creation metadata saxlanır. Browser CMS-in sabit admin səhifəsinə redirectsiz xarici returnTo almadan yönləndirilir. Code/assertion session əvəzi kimi sonrakı API-lərdə qəbul edilmir.

Login CSRF/state binding, cookie siyasəti, key validation və replay transaction-ları inteqrasiya testinin bloklayıcı mövzularıdır. Bu xüsusi bridge ümumi OAuth/OIDC implementasiyası adlandırılmır və rəsmi sertifikasiya iddiası yoxdur.

## Backchannel

Launch begin/exchange/revocation/catalog mesajları HTTPS üzərindən peer-in imzalı qısaömürlü assertion-ı ilə autentifikasiya olunur. Mesaj `iss`, `aud`, HTTP method/path, body hash, `jti`, `iat`, `exp`-ə bağlıdır; replay qeydi expiry+skew-dən az saxlanmır. Arbitrary platform/CMS endpoint-i proxy edilmir. Host allowlist/DNS/IP yoxlaması metadata/internal/private şəbəkələrə SSRF-i bloklamalıdır; legitim private yerləşdirmə yalnız explicit operator konfiqurasiyası ilə açılır.

## Sessiya və revocation semantikası

- Bridge sessiyası default maksimum 8 saat absolute lifetime, 30 dəqiqə idle; aktivliyi sonsuz uzatmır. Dəqiq tətbiq Better Auth spike-da yoxlanır. Yeni bridge sessiyası almaq üçün yenidən launch lazımdır.
- Yerli login ayrıca local session siyasətinə tabedir. Bridge logout default cari CMS sessiyasını bağlayır; bütün layihələrdə universal logout vəd edilmir. Platformadan çıxış əvvəl yaranmış yerli sessiyaları avtomatik bağlamır.
- Yerli hesab deaktivləşməsi bütün həmin user sessiyalarını, yerli mapping/etibar ləğvi yalnız uyğun bridge provenance sessiyalarını invalid edir. Hər auth request yerli aktivlik/epoch yoxlayır; cache varsa revoke invalidation məcburidir.
- Platforma membership/subject ləğvini signed idempotent revocation mesajı ilə göndərir; CMS monotonic version/epoch saxlayır. Təkrar/köhnə mesaj yeni icazəni geri aça bilməz. Yenidən əlaqədə revoke state reconcile olunur.
- Platforma əlçatmaz olanda mövcud bridge sessiyalarının lokal TTL-dək davam etməsi qəbul edilən tradeoffdur. Yerli admin dərhal revoke edə bilər. Hər request-də mərkəzi introspection və ya məcburi renewal yoxdur.

## Dropdown və müstəqillik

Platforma müştəri kabineti yalnız həmin istifadəçinin layihələrini verir. CMS-də cached minimal kataloq ad, approved local login URL və project ID saxlayır; kommersiya məlumatı yoxdur. Snapshot köhnədirsə bu göstərilir, siyahı heç bir auth grant yaratmır.

Mərkəz əlçatandırsa hədəfə giriş yuxarıdakı axınla olur. Platforma sessiyası yoxdursa platforma login tələb edə bilər; 'bir klik' hər vəziyyətdə şifrəsiz giriş zəmanəti deyil. Mərkəz əlçatmazdırsa digər CMS-in yerli login səhifəsinə keçid göstərilir; sessiya/parol serverlərarası kopyalanmır. Cari CMS-in kontent əməliyyatları bu cəhddən asılı qalmır.
