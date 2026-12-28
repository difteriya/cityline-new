# Məhsul və vəziyyət

2026-10-18 son dizayn: [brauzer şərhləri təhvili](docs/agents/12-cityline-home-visual-comments.md). Hərəkətli mətn inset/açıq yaşıl/yuxarı boşluqla, xidmətlər5 SVG ilə, header/mobil CTA Əlaqə ilə yeniləndi. Tarif CMS-də custom toggle siyahısı yoxdur; yalnız internet/TV qiymətləri idarə edilir. Bu yoxlama yeni toggle implementasiyası deyil. TS/39SSR/CMSbuild/browser/data baseline PASS; engine0.1.6 və31 kontent qorunur.

2026-10-18 latest: [modul CSS qəbul təhvili](docs/agents/11-cityline-module-css.md), DifCMS0.1.6. Hər modul üçün scoped CSS editor/live preview/clear/undo/draft/publish işləyir.39 unit/SSR+9 HTTP+4 media+1 CSS API, TS və CMS/Next build PASS. İlkin görünüş və31 kontent bərpa/qorunub. Generic portable fresh7 test ayrıca sahib sübutudur; production deyil.

2026-10-18 latest: [dinamik Cityline slayderi](docs/agents/10-cityline-dynamic-slider.md), DifCMS0.1.5. CMS add/remove/pointer+keyboard reorder/media/undo və save/publish tətbiq/test olunub. İlkin4 slayd və digər30 publication qorunur. Desktop800px, mobil əvvəlki ölçüdə. Bu qeyd aşağıdakı əvvəlki versiya məlumatlarını yeniləyir.

2026-10-18 cari media işi: [09-cityline-media-integration.md](docs/agents/09-cityline-media-integration.md). DifCMS0.1.3/SQL3 yerli inteqrasiya, image/video/PDF upload və hero picker save/publish/restore PASS;31 kontent qorunub. Generic selected-detail refresh düzəlişi0.1.4 ilə tətbiq/test olunub. Sonrakı köhnə0.1.1 qeydləri tarixi məlumatdır; production deyil.

**Cari Cityline vəziyyəti:** [08-cityline-home-tariffs.md](docs/agents/08-cityline-home-tariffs.md). Ana səhifə 9 CMS bölməsi, TV toggle-ları, ailə/biznes headeri və ayrıca biznes səhifəsi yerli CMS-də işləyir. Generic engine Cityline vendor-dakı DifCMS 0.1.1 arxivlərindən gəlir. Aşağıdakı ilkin agent reyestri tarixi məlumatdır.

**Cari ayırma:** DifIntel və DifCMS ayrı layihələrə çıxarılıb; bu sessiya Cityline üçün qalır. [Cari source sərhədləri və tamamlanmamış Cityline işləri](docs/architecture/product-separation.md) aşağıdakı tarixi ümumi reyestri yeniləyir.

Son yenilənmə: 2026-10-17 (Asia/Baku). Agent 1–6 ilkin təməlləri hazırdır; Agent 7 Cityline saytını hazırlayıb, koordinator CMS content/publish və canlı builder inteqrasiyasını tamamlayıb. Production buraxılış deyil.

## Məhsullar

**Platforma:** yalnız sahib platforma superadminidir. Müştərilər, layihələr, sifariş/iş təklifləri, domen/hosting qiymətləri və müddətləri, müqavilələr, support və əl ilə ödəniş uçotu. Müştəri kabineti yalnız öz layihələrini və onların CMS keçidlərini göstərir. Kommersiya məlumatları superadminə məxsusdur.

**Müstəqil CMS:** hər layihəyə ayrı quraşdırılır. Yerli hesablar, admin UI, kontent bazası, media, modullar və sayt öz hostingindədir. Bir müştərinin çox layihəsi ola bilər; layihələr eyni CMS bazasını paylaşmır.

Nümunə: Fəridə → Cityline, GSP, IOTECH, GPS plus. Bunlar təsdiqlənmiş məhsul nümunələridir, bu mərhələdə yaradılmış real hesablar deyil. QA üçün ikinci, uydurma müştəri də tələb olunur.

## Təsdiqlənmiş imkanlar

- Platformadan bir kliklə təhlükəsiz giriş və hər CMS-də ayrıca birbaşa yerli giriş.
- Quraşdırılmış/icazəli modulların müştəri admini tərəfindən aktivləşdirilməsi.
- Kontent növləri AI ilə kod deposunda developer tərəfindən hazırlanır; panel hazır formaları idarə edir.
- İlk builder hazır bölmələr, sabit identifikatorlar və versiyalı JSON istifadə edir. Sərbəst nested redaktor gələcək mərhələdir.
- Əməkdaşlıq bitəndən sonra CMS məhdudiyyətsiz həmin quraşdırılmış versiya ilə işləyir; gələcək yeniləmə və support ayrıca prosesdir.
- Support qrafiki və əl ilə ödənişlər; qismən ödəniş/qalıq. Online payment gateway yoxdur.

## Cityline

Mövcud struktur və kontent saxlanılır, dizayn modernləşir. AZ əsas, RU/EN əlavə, admin AZ. Ortaq səhifə strukturu, dilə görə mətn və şəkillər. AZ fallback; tərcüməsiz səhifə tamamlanmış RU/EN kimi indekslənmir.

Tarif səhifəsi köçürmədə əsas mənbədir; fərqlər yayımdan qabaq təsdiq siyahısına çıxarılır. Tariflərin runtime mənbəyi **yerli layihə bazasıdır**, platforma deyil. Cari scope: tarif müqayisəsi, xidmətlər, kampaniyalar, kateqoriyalı yazılar, texniki işlər və Cityline-ın həqiqi səhifələri. Əhatə sahələri və mövzunun demo/FAQ/shop bölmələri təxirə salınıb. Şəxsi kabinet/ödəniş xarici keçidlərdir. Müraciət yerli paneldə saxlanır və e-poçta göndərilir.

Çatbot: hazır ssenari + lokal AI; yalnız published məlumat. Qiymətləri birbaşa yerli tarif xidmətindən alır; istifadəçinin istəyi ilə müraciət yaradır. Model resursu və AZ keyfiyyəti hələ ölçülməyib.

## Stack qərarı

TypeScript; NestJS + Fastify; PostgreSQL + Drizzle; Better Auth; platforma/CMS adminləri React + Vite + Tailwind; ictimai sayt Next.js + React + next-intl; dnd-kit + Lexical; Sharp və yerli media diski; pg-boss; Nodemailer/SMTP; Ollama, Qwen3-8B, Qwen3-Embedding-0.6B, pgvector; Linux + Docker Engine/Compose + Caddy; Vitest, Playwright, axe-core, Lighthouse.

Platforma backend/admin, CMS backend/admin və builder/renderer paketlərinin dəqiq versiyaları/lisenziya inventarları öz sənədlərində saxlanılır; developer yoxlamaları aparılıb. CMS content və widget asılılıqları da inventarlaşdırılıb; chatbot hissəsinin uyğunluğu yoxlanmayıb və həmin asılılıqlar seçilən versiyalarda yoxlanacaq. Proqram təminatının pulsuz olması server, SMTP və ehtiyat saxlama resurslarının pulsuz olmasına zəmanət deyil.

## Əhatədən kənar

E-commerce implementasiyası, UI-də kontent tipi kod generasiyası, ödəniş gateway-i, müştəri maliyyə portalı, avtomatik production provisioning. Qrenki təqdim edilməyib və analiz olunmayıb. Sənədlərdə gələcək yol verilməsi hazır modul olduğu demək deyil.

## Cari capability reyestri

| Capability | Vəziyyət | Son runtime sübutu |
|---|---|---|
| Arxitektura və müqavilələr | Sənəd spesifikasiyası | Tətbiq edilmir |
| Platforma girişləri, müştəri və layihə API-si | İlk backend implementasiyası tamamlanıb | Build/typecheck PASS; 28/28 HTTP/Better Auth/Drizzle/PGlite developer testi PASS; production PostgreSQL və müstəqil QA NOT RUN |
| Platforma superadmin/müştəri paneli və layihə seçimi | İlk UI implementasiyası tamamlanıb | Build/typecheck PASS; 16/16 komponent/adapter testi, real Vite→API inteqrasiyası və koordinatorun desktop/mobil brauzer yoxlaması PASS; müstəqil QA/production HTTPS NOT RUN |
| Müstəqil layihə CMS-inin yerli girişləri, admin/settings API-si və descriptor reyestri | A1 backend təməli tamamlanıb | Build/typecheck PASS; 28/28 HTTP/Better Auth/Drizzle/iki PGlite developer testi PASS; remote fetch bağlı ssenari PASS; production PostgreSQL/HTTPS və müstəqil QA NOT RUN |
| Yerli CMS giriş/admin/settings interfeysi | İlk UI implementasiyası tamamlanıb | 24/24 komponent/adapter/resource testi, real Vite→CMS API/PGlite inteqrasiyası və koordinatorun desktop/mobil brauzer axınları PASS; müstəqil QA/production HTTPS NOT RUN |
| Təhlükəsiz layihə keçidi | NOT IMPLEMENTED | NOT RUN |
| Hazır bölməli builder və ayrıca renderer | 25 core element, 6 Cityline modulu və canlı CMS inteqrasiyası hazırdır | Build/typecheck PASS; renderer 32/32, builder 12/12 test PASS; koordinatorun real pointer/keyboard DnD, JSON roundtrip, locale və responsive yoxlaması PASS; müstəqil QA NOT RUN |
| CMS kontent saxlama/yayımlama | İlk implementasiya hazırdır | API 33/33 test, CMS admin build və real draft/publish brauzer axını PASS; production NOT RUN |
| Cityline public sayt | AZ/RU/EN routes, real published CMS API | Agent 7 təhvilinə bax; RU/EN şirkət tərcümələri gözlənilir |
| Chatbot | Ssenarili bot, AI yoxdur; mətn, cavab və rənglər CMS-dən idarə olunur; [təhvil](docs/agents/14-cityline-chatbot.md) | 12/12 developer testi və brauzer yoxlaması PASS; production və müstəqil QA NOT RUN |
| Müraciət göndərmə | Yalnız development JSONL saxlanması; e-poçt/CMS paneli NOT IMPLEMENTED | Production NOT RUN |
| Quraşdırma və bərpa | NOT IMPLEMENTED | NOT RUN |

Platforma, A1 yerli CMS backend/interfeys təməli və müstəqil builder paketləri tamamlanıb; [platforma backend təhvili](docs/agents/02-platform-api.md), [platforma interfeys təhvili](docs/agents/03-platform-admin.md), [CMS backend təhvili](docs/agents/04-cms-api.md), [CMS interfeys təhvili](docs/agents/05-cms-admin.md), [builder/renderer təhvili](docs/agents/06-page-builder.md). Builder CMS-də draft/ETag/publish ilə saxlanır; standalone preview ayrıca RAM/JSON rejimidir. [Cari inteqrasiya sənədi](docs/agents/07-cms-integration.md). Platformada istifadəçi siyahısı və tam membership təyinat redaktəsi üçün backend əlavəsi lazımdır. Agent 9-un bridge-i və digər agentlər ayrıca başlanılmalıdır. [Ardıcıllıq](docs/architecture/agent-ownership.md), [açıq seçimlər](docs/architecture/open-questions.md).
