# Agent 7 — Cityline ictimai sayt və kontent modulu

updatedAt: 2026-10-17 (Asia/Baku). Owner: Agent7. Status: public site/module implemented; developer verified against actual local CMS published API; production/independent-QA NOT RUN.

## Ownership və nəticə

`apps/cityline/**`, `modules/cityline/**` və bu sənəd. Agent 7 başqa agent/subagent/thread yaratmayıb. WP administratoruna login etməyib, production-a yazmayıb, TLS yoxlamasını söndürməyib. Git repo olmadığı üçün git init/commit yoxdur. Root/core CMS API/admin/renderer genişlənməsini istifadəçinin son icazəsi ilə koordinator edib; Agent 7 həmin core ownership fayllarını dəyişməyib. Əvvəl açıq 4100/5173/4200/5273/5373 serverlərinə toxunulmayıb. Yeni sayt preview-i 5473-dədir; koordinatorun əlavə CMS API/UI preview-ləri 4201/5274-dür.

İşləyən nəticələr:

- Next.js SSR sayt: original Cityline yaşıl markası, yerli logo və OFL Manrope, responsive header/hero/tarif/xidmət/kampaniya/texniki iş/footer; naviqasiya, mobile menu, 3 tarifə qədər müqayisə, internet/TV tab-ları, kateqoriya üzrə Posts filter-i və əlaqə kanalları.
- AZ `/az` əsasdır; `/ru`, `/en` AZ fallback göstərir. Hər route HTML lang, fallback mətnində lang=az, canonical/noindex, yalnız ready alternates/sitemap; qeyri-mövcud route hər dildə actual404. Tərcümələr uydurulmayıb.
- Agent6-nın real PageRenderer kitabxanası, exact v1 page JSON və trusted Cityline block registry istifadə edilir. Builder sections hero/text/tariffs/services/campaigns/posts/technical/contact source sırası ilə işləyir. Tarif props qiymət daşımır; local UUID ref və published revision resolver istifadə edir.
- Real local CMS `/api/v1/public/entries` adapteri: pagination, request-local cache, no-store, published-only entries, configured CMS unavailable→503, unpublished/missing page→404; fixture ilə səssiz əvəz edilmir. Hazırkı 5473 origin4201-ə qoşulub, 30published entry oxuyur.
- Framework-siz Cityline content model, 8 code-first type/definition, strict business validators, metadata editor fields/default draft payload-lar və 30 stable-UUID ilk import record-u. Posts və kateqoriyalar ayrı local entry-lərdir. Site settings həqiqi phone/mail/address/account və verified footer linklərini idarə edir. CMS live preview project entry actual published source-u oxuyur.
- Real public HTML/REST/sitemap kontent inventarı; original dates və source provenance; 4 kampaniya featured şəkli, SmartHome7şəkil qalereyası, real tarif authority-si, köhnə qiymət/demo/legal/rəy konflikt siyahısı və legacy308 mapping. Əhatə plugin-i son istifadəçi qərarına görə tam kənardadır.
- Organization, BreadcrumbList və həqiqi Posts üçün BlogPosting JSON-LD; unique metadata, OG/Twitter real logo, XML/JSON escaping, default staging robots disallow-all. Mənbə rating/review/FAQ iddiası yaradılmır.

Koordinatorun browser sübutu: CMS draft save canlı H1-i dəyişməyib → publish canlı H1-i dəyişib → original H1 restore+publish; real hero CTA `#tarifler` saxlanılıb. Drag/drop/add/edit/undo və tarif tab/compare ayrıca koordinator tərəfindən yoxlanıb. Bu, Agent7 unit testindən ayrı koordinator yoxlamasıdır və müstəqil QA deyil. Mobil vizual yoxlamanın yekun sübutu koordinator təhvilində ayrıca qeyd edilməlidir.

## Dəqiq snapshot və mühit

Working tree SHA snapshot: [SOURCE-SNAPSHOT.json](../../apps/cityline/SOURCE-SNAPSHOT.json), 97app/module source sənədi. Snapshot faylının SHA256-sı: `886f6a24985b0d885dc47f360b43d4bd73a53eb690feb16240324c0521f3a4e2`. Public source/asset provenance54qeyd: [SOURCE-PROVENANCE.json](../../apps/cityline/SOURCE-PROVENANCE.json). Sirlər, local test credentials və session cookie-lər bu sənədlərə daxil edilməyib.

Windows x64, PowerShell7.6.5, Node24.15.0, npm11.12.1. Exact pins: Next16.4.2, next-intl4.14.9, React/ReactDOM19.3.1, TypeScript7.0.2, Prettier3.9.10, local page-renderer0.1.0. Public npm peer/license metadata və local installed version uyğunluğu yoxlanıb. App-local lock/cache; global npm config dəyişməyib.

## Developer yoxlamaları

| Yoxlama | Nəticə |
|---|---|
| `npm run typecheck` | PASS |
| `npm test` | PASS —17/17 source/domain/adapter/readiness testi |
| `npm run test:http` | PASS —8/8 actual5473/4201HTTP testi |
| `npm run build` | PASS —Next production webpack build, SSR page və dynamic published sitemap |
| `npm run licenses` | PASS —133locked/61installed;0unknown-license review;9registryexactpin+1localrenderer |
| Source/module JSON real renderer registry validation | PASS —bütün migration builderPage-lər |
| Configured API outage/empty publication/actual revision adapter | PASS —no fixture fallback unit ssenariləri |
| AZ/RU/EN canonical/noindex/H1/unknown404, redirects, staging robots, XML sitemap, contact no-form, JSON-LD | PASS —actual HTTP |
| Desktop/CMS draft→publish→restore/tariff compare | Koordinator browser PASS, Agent7 independent QA deyil |
| Mobil visual, axe/Lighthouse/real CWV, production PG/HTTPS, backup restore, deployment | Agent7 NOT RUN; müstəqil QA NOT RUN |

Build və testin ilk sandbox EPERM halları ayrıca worker/subprocess icazəsi və subprocesssiz Node test isolation ilə aradan qaldırılıb; icra edilməmiş yoxlamaya PASS yazılmayıb. Keçən testlər əlavə dəyişiklik olmadan təkrarlanmayıb. Son build compile/typecheck daxil olmaqla uğurludur.

## Qalan scope və release sərhədi

Lead persistence/SMTP və yeni fayl upload/media private-public lifecycle NOT IMPLEMENTED; saxta form success yoxdur. Mövcud şəkil URL/alt/gallery field-ləri dəyişə bilər, bu yeni media upload capability-si deyil. Dinamik module business copy üçün RU/EN projection tamamlanmayıb; locale başlığını çevirmək bütün dependency-ləri indekslənə bilən etmir. Core page-də həqiqi translation+approval işləyir. Bridge/SSO, chatbot, billing/payment gateway və production deployment bu paket deyil.

Əhatə `/coverage-area`/plugin/CPT tam deferred-dir. Norflo FAQ/channel/movie/shop və lorem-ipsum hüquqi səhifələr, başqa şirkətin reviews-ları köçürülməyib. Online ödəmə original `#` linki olduğu üçün düymə uydurulmayıb. Tariff authority `/tarifler/`dir; service template-də köhnə100/200/500 qiymətləri konflikt auditindədir. Local CMS mövcud redaktələri future seed ilə avtomatik overwrite edilmir. TV upload mənbədə göstərilmədiyindən yeni seed null verir; public UI əvvəldən olan rəqəmi də göstərmir. Production kontent təsdiqi və redirect cutover ayrıca qərardır.

DB migration Agent7 tərəfindən yoxdur. İlk seed importdan əvvəl backup, stableID/slug conflict və revision/locale approval yoxlanmalıdır. App rollback əvvəlki app/module/renderer snapshot-u ilədir; published tarif/page pointer-ını özü geri çevirmir. CMS source/db migration/rollback sübutu koordinatorun CMS handoff-una aiddir. Mərkəzi platforma auth/commercial status, paid API/CDN və trial credit yerli saytın iş şərti deyil. HTTP→CMS əlaqəsi local development portudur; production HTTPS test edilməyib.

Kod xəritəsi: [frontend context](../../apps/cityline/FRONTEND-CONTEXT.md), [module context](../../modules/cityline/README.md), [source/redirect/conflict audit](../../apps/cityline/MIGRATION.md), [dependency/license inventory](../../apps/cityline/THIRD-PARTY.md). Bu təhvil production-ready release bəyanatı deyil.
