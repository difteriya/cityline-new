# Cityline mənbə və köçürmə auditi

2026-10-17. Public HTML, WordPress public REST və sitemap normal TLS yoxlaması ilə Windows HTTPS vasitəsilə oxunub; Node/web tool-un bəzi sorğuları uğursuz olduqda TLS bypass edilməyib. `sources/fetch-manifest.json` ilkin 10 sorğunun real status/time qeydləridir. Sonrakı public service/media sorğularının local file timestamp/SHA-ları `SOURCE-PROVENANCE.json`-da saxlanılır. `modules/cityline/migration.json` hər source record üçün URL, original date/modified və raw capture timestamp verir. WordPress adminə Agent 7 login etməyib; texniki işləri koordinator istifadəçinin read-only icazəsi ilə oxuyub. Həmin admin oxunuşunun yalnız günü məlumdur; dəqiq fetch vaxtı uydurulmur.

## Kontent inventarı və redirect qərarı

| Mövcud mənbə | Yeni canonical / status | Qərar |
|---|---|---|
| `/`, WP135 home-three | `/az` | Orijinal AZ hero, real tariflər/xidmətlər/kampaniyalar, texniki məlumat; Cityline dizaynı |
| `/tarifler/`, WP149 | `/az/tarifler` | Authority: 6 paket + fərdi biznes təklifi; məbləğ/sürət bir projection-da |
| `/xidmetler/`, WP137 | `/az/xidmetler` | 5 həqiqi xidmətin published siyahısı |
| `/about-us/`, WP139 | `/az/about-us` | Cityline mətni; başqa təşkilatın Google rəyləri çıxarılıb |
| `/elaqe/`, WP159 | `/az/elaqe` | Həqiqi telefon, e-poçt, ünvan; form yerinə işlək mail/tel kanalları |
| `/blog/`, WP157 | `/az/blog` | 2 yayımlanmış Posts + real category refs; blank page kontenti əvəzinə published siyahı |
| `/xidmetlerimiz/internet-xidmeti/`, `/iptv/`, `/reqemsal-tv/`, `/telefoniya/`, `/hostinq/` | Eyni path-lar `/az` prefixi ilə | Əsas Cityline mətnləri saxlanılıb; mövzu demo rəyləri/stale inline internet tarifləri kənardadır |
| `/tarif/smart-home/`, `/qaygi-xətti/`, `/dost-xətti-2/`, `/gələcəyə-aparan-xətt/` | Eyni `/az/tarif/...` | Bunlar WP tarif CPT kampaniyalarıdır; əsas 6 qiymət planı ilə qarışdırılmır |
| 2 `/uncategorized/...` Posts | Eyni `/az/uncategorized/...` | Original AZ mətn və yayımlanma tarixləri saxlanılıb; `Uncategorized` real mənbə category-sidir |
| WP texniki işlər 2725, 2341, 2324 | `/az/texniki-isler` siyahısı | 3 actual ünvan, start/end/status; naməlum end null saxlanılıb; dəqiq original public permalink hələ təsdiqlənməyib |
| `/kampaniyalar` | Yeni `/az/kampaniyalar` | Mövcud 4 kampaniyanın navigation/list projection-u, yeni fakt deyil |
| `/coverage-area/`, `/ehate/*`, coverage plugin CPT/taxonomy | DEFERRED | İstifadəçinin son qərarı ilə UI/module/map/search tam kənardadır. Yeni saytda 404/noindex; production cutover-da legacy retain/redirect qərarı ayrıca verilməlidir |
| `/channel-list/` WP762, `/faq/` WP151 | EXCLUDED | Norflo/demo ingilis məzmunu; təsdiqli Cityline FAQ və kanal siyahısı deyil |
| `/privacy-policy/` WP3, `/terms-conditions/` WP153 | EXCLUDED | Lorem ipsum; hüquqi mətn uydurulmayıb. Yeni saytda 404/noindex |
| `/testimonials/` WP141 | EXCLUDED | Başqa brend/şəxslərin demo rəyləri; Cityline müştərisi kimi istifadə edilmir |
| `/movies/` WP1429, `/shop/` WP10 | EXCLUDED | Theme/demo/out-of-scope; e-commerce yaradılmayıb |
| Draft WP14 Refund & Returns Policy | NEVER IMPORTED | Public olmayan draft köçürülmür |

Canonical trailing slash olmadan normallaşır. Root → `/az`, əvvəlki əsas menyu yolları və `tarif/:slug`, `xidmetlerimiz/:slug`, `uncategorized/:slug` 308 redirect alır. Unicode slugs original semantic path ilə qorunur. Naməlum slug hər dildə həqiqi 404-dür. Redirect production domenində tətbiq edilməyib; lokal Next config implementasiyası və HTTP testi var.

## Qiymət authority-si və konfliktlər

| Mənbə | Müşahidə | Köçürmə qərarı |
|---|---|---|
| `/tarifler/` | Internet 200/300/1000: 25/30/45 AZN, base upload 200/300/1000 | Authority kimi istifadə edilir |
| `/tarifler/` TV tab | Internet+TV 200/300/1000: 30/35/50 AZN; IPTV250+, rəqəmsal130+ | TV upload ayrı verilməyib; seed null, UI həmin dəyəri göstərmir |
| Internet/IPTV service template | Köhnə 100/200/500 və 500=30 AZN kimi inline hissələr | Təkrar qiymət mətnləri çıxarılır; əsas internet service-ə reference tariff block seed-i verilir |
| Homepage Internet200 | `Müəyyən ərazilər üçün`, GPON wording fərqlənir | Tarif səhifəsinin şərtləri əsasdır; original HTML auditdə qalır |
| Bütün qiymət səhifəsi | Müəyyən ərazilərdə 200 Mbps-dən aşağı ola bilər | Mənbədəki qeyd UI-də saxlanılıb; əhatə yoxlaması təsdiqi kimi göstərilmir |
| Header/footer ödəmə | `https://cityline.az/#` dead anchor | Real gateway URL uydurulmur, payment field null və button yoxdur |
| Haqqımızda | `IT Training 4U` Google review widget | Cityline review/rating schema yaradılmır |

Bu konflikt siyahısı production kontent təsdiqini əvəz etmir. Local CMS-in cari ilk seed-də TV upload numeric ola bilər; public UI onu göstərmir və gələcək source seed null verir. Gələcək import mövcud draft/publication-ı avtomatik overwrite etməməlidir.

## Media və dillər

Original logo/mark `Group-5.svg` / `Group-6.svg`-dən yerli `public/brand`-ə köçürülüb. 4 kampaniyanın featured şəkli `sources/media-{wpId}.json` ilə əlaqəlidir; fayllar `content-{wpId}.jpeg`dir. Smart Home qalereyasının 7 original şəkli `gallery-2638-{index}.jpeg`dir. Featured media ID-si 0 olan iki Posts üçün şəkil uydurulmayıb. Public mənbə media-ları artıq istifadəçinin miqrasiya icazəsi çərçivəsindədir; yeni üçüncü tərəf stock asset alınmayıb.

AZ original yayımlanmış biznes kontenti əsasdır. RU/EN üçün verified published tərcümə aşkarlanmayıb. Mətnlər AI ilə tərcümə olunaraq ready işarələnməyib. Naviqasiya UI sözləri lokal dictionary-dir; bütün biznes məzmunu AZ fallback olaraq `lang=az` ilə işarələnir. Real translated core səhifələr explicit CMS approval + renderer required-fields yoxlaması ilə indekslənə bilər. Dynamic module content-in RU/EN projection-u qalan işdir.

17 source/domain/adapter unit testi və 8 real HTTP testi PASS. Koordinator desktop görünüşü və live CMS draft/publish/restore axınını ayrıca yoxlayıb; mobil vizual yoxlamanın yekun sübutu onun təhvilində ayrıca qeyd edilməlidir. Production DB/HTTPS, Search Console indexation, real CWV field-data və müstəqil QA NOT RUN. Lead/SMTP və yeni media upload/media lifecycle NOT IMPLEMENTED.

