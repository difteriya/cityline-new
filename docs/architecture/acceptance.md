# QA üçün qəbul qapıları

Hazırkı ümumi vəziyyət: **bütün runtime ssenariləri NOT RUN**. Aşağıdakılar Agent 10-un test planına çevriləcək; nəticə cədvəli deyil. Hər sınaqda commit/snapshot, release versiyaları, mühit, addımlar, gözlənilən/faktiki nəticə və sübut yolu qeyd edilməlidir. İcra edilməyən və bloklanan sınaqlar ayrıca qalır.

Fixture: Müştəri A=Fəridə; onun Cityline/GSP/IOTECH/GPS plus layihələri; Müştəri B=uydurma QA müştərisi və ayrıca layihə. Ən az iki real ayrılmış CMS baza/media mühiti, fərqli yerli hesablar və mərkəzi platforma lazımdır. Sadəcə UI mock-u izolasiya sübutu deyil.

| ID / gate | Sınaq | Gözlənilən nəticə / sübut |
|---|---|---|
| G1-01 İlkin | Platforma superadmin və customer login/logout | Ayrı ekran/capability; customer superadmin API-sinə çıxmır |
| G1-02 İlkin | Fəridə project ID/customer ID-ni B ilə dəyişir; API/read/write/launch | Məlumat və existence leakage yoxdur, əməliyyat rədd edilir |
| G1-03 İlkin | Customer response/network/export/error payload-ları | Qiymət, müqavilə, support, payment və daxili qeydlər yoxdur |
| G1-04 İlkin | Dropdown, direct URL, refresh/back, iki tab | Layihə konteksti qarışmır; səhv CMS-ə save yoxdur |
| G2-01 Bridge | Düzgün mapping və aktiv icazə ilə launch | Təhlükəsiz yeni yerli sessiya; email-based auto-link yoxdur |
| G2-02 Bridge | Code/nonce təkrar, expired code/assertion, wrong audience/issuer/project, saxta key/alg | Hər biri rədd; sessiya yaranmır; secret-siz audit |
| G2-03 Bridge | Login CSRF, state/cookie itməsi, başqa brauzer transaction-ı | Account swap/session fixation olmur; real brauzer cookie sübutu |
| G2-04 Bridge | Local mapping/user/etibar revoke; key rotation; köhnə revoke replay | Uyğun bridge sessiyaları invalid; password sessiya qaydası qorunur |
| G2-05 Bridge | Hub membership revoke + offline CMS | Yeni launch rədd; əvvəlki sessiyanın yalnız sənədlənmiş TTL tradeoff-u; local revoke dərhal |
| G2-06 Bridge | Arbitrary redirect/host/internal metadata URL | Open redirect/SSRF rədd; origin allowlist təsdiqi |
| G2-07 Müstəqillik | Platformanı şəbəkədə blokla, CMS brauzer cache-ni təmizlə | Yerli login/UI assets/redaktə/publish/sayt işləyir; gizli hub auth/cron/license yoxdur |
| G2-08 Müstəqillik | Hub yoxkən digər layihəyə dropdown | Köhnə kataloq xəbərdarlığı + local login fallback; avtomatik giriş yalanı yoxdur |
| G3-01 Kontent | Draft yarat, public/preview ilə oxu | Draft yalnız authorized preview-da; token public cache/log-a düşmür |
| G3-02 Kontent | İki admin eyni revision-u dəyişir | İkinci köhnə save konflikt; səssiz overwrite yoxdur |
| G3-03 Kontent | Restore → preview → publish | Restore yeni draftdır; publish-dək live dəyişmir |
| G3-04 Tarif | Köhnə page restore və ayrıca tariff restore/publish | Page restore aktual published tariff-i saxlayır; tariff restore açıq publish-dən sonra bütün istehlakçılara təsir edir |
| G3-05 Tərcümə | RU/EN missing/ready/needs_review, AZ mənbə dəyişməsi | Field fallback yazını dəyişmir; mixed locale hazır kimi indekslənmir; canonical/hreflang/sitemap uyğun |
| G3-06 Media | Draft/private müqavilə və public variant URL-ləri | Private URL auth tələb edir; MIME/path/size təhlükələri rədd |
| G3-07 Builder | Add/reorder/duplicate/undo/keyboard/save/reopen | IDs və translations qorunur; published renderer uyğun; editor public bundle-a daxil deyil |
| G3-08 Modul | Not-installed/not-granted/unsupported dependency aktivləşdirmə | Rədd edilir; hub offline qəbul edilmiş grant işləyir; depair data silmir |
| G4-01 Maliyyə | Aylıq qrafik, overdue partial allocation, artıq məbləğ, fərqli currency | Minor unit dəqiq hesab; partial və isOverdue birlikdə qorunur; artıq məbləğ kredit; currency mismatch rədd |
| G4-02 Maliyyə | Eyni idempotency key-ni təkrar/fərqli payload ilə; HTTP retention-dan sonra eyni recordingId ilə istifadə et | Eyni receipt bir dəfə; fərqli payload conflict; permanent dedup qalır; reversal audit saxlayır |
| G4-03 Lifecycle | Cooperation ended/support/archive status dəyişdir | CMS, modul və yerli giriş dəyişmir; kommersiya statusu audit olunur |
| G5-01 Müraciət | Forma/chatbot lead + SMTP failure/retry | Bir lead; bazada qalır; e-poçt uğuru yalandan göstərilmir |
| G5-02 Chatbot | Published/draft/unpublish, başqa layihə, aktual tarif, unknown sual/model down | Data leak yoxdur; köhnə qiymət uydurulmur; ssenari/fallback işləyir |
| G5-03 Sayt | Mobil, keyboard, axe, əsas URL, SEO və performans | Əsas axınlar keçir; ölçülmüş nəticə/mühit göstərilir, qüsurlar gizlədilmir |
| G6-01 Release | Versiya uyğunluğu, migrasiya, backup və ayrıca hosta restore | DB+media+release uyğun; restore real yoxlanır; iki production writer yoxdur |

Təhlükəsizlik/izolasiya/müstəqillik və bərpa gate-lərində kritik/yüksək FAIL buraxılışı bloklayır. NOT RUN PASS sayılmır. Sənəd link/consistency yoxlaması runtime gate-ləri əvəz etmir.
