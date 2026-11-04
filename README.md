# Vahid platforma və müstəqil CMS

2026-10-18 cari Cityline: [mediateka təhvili](docs/agents/09-cityline-media-integration.md). Yerli0.1.3 inteqrasiya upload/picker/publish və data qorunması testlərindən keçib; selected-detail refresh patch0.1.4 tətbiq/test olunub. Aşağıdakı no-upload/əvvəlki versiya qeydləri tarixi məlumatdır, production qəbul deyil.

**2026-10-17:** DifIntel (`F:\Codex GPT\DifIntel`) və DifCMS (`F:\Codex GPT\DifCMS`) ayrıca layihələrə çıxarılıb. Bu sessiyada Cityline davam edir. Əvvəl [ayırma və Cityline WIP təhvilini](docs/architecture/product-separation.md) oxuyun; aşağıdakı ümumi quruluş əvvəlki mərhələnin xəritəsidir.

Sahibin müştəri/layihə platforması və hər layihənin öz hostingində müstəqil işləyən CMS-i. Root npm workspace yoxdur; app-lar ayrıca lockfile ilə qurulur.

- apps/platform-api və apps/platform-admin: superadmin/müştəri girişləri, müştərilər, layihələr və layihə seçimi.
- apps/cms-api və apps/cms-admin: yerli login/admin/settings, kontent, draft/revision/publish, ETag və canlı builder.
- packages/page-builder və packages/page-renderer: 25 core element, drag-and-drop, dillər, undo/redo, JSON import/export və ayrıca SSR renderer.
- apps/cityline və modules/cityline: Cityline saytı, 8 kontent növü, 6 əlavə builder modulu, AZ/RU/EN routes və SEO.

Cari development: [Cityline](http://127.0.0.1:5473/az), [Cityline CMS](http://127.0.0.1:5274/content), [vahid panel](http://127.0.0.1:5173/), [standalone builder](http://127.0.0.1:5373/). Login məlumatları ignored local test access fayllarındadır; public sənədə əlavə etməyin.

Əvvəl [AGENTS](AGENTS.md), [PROJECT](PROJECT.md), [arxitektura](docs/architecture/README.md), [müqavilələr](docs/contracts/README.md), [ownership](docs/architecture/agent-ownership.md) və [qəbul meyarlarını](docs/architecture/acceptance.md) oxuyun. Yeni CMS composition-u, başlatma əmrləri və sübutlar [inteqrasiya təhvilindədir](docs/agents/07-cms-integration.md); Cityline kontenti/SEO üçün [Agent 7 təhvili](docs/agents/07-cityline.md).

Developer yoxlamaları: platforma API 28/UI 16; CMS API 33/UI 24; renderer 32/builder 12; Cityline 17 unit + 8 HTTP test PASS. CMS disk-backed development PGlite ilə işləyir, public sayt yalnız published snapshot oxuyur. RU/EN şirkət tərcümələri tamamlanana qədər AZ fallback/noindex tətbiq olunur. Əhatə sahələri və mövzunun demo bölmələri daxil deyil.

Production PostgreSQL/HTTPS, deploy/backup/restore, müstəqil QA, SSO/bridge, media upload, chatbot və müraciət göndərmə hələ tamamlanmayıb. Mərkəzi panelin kommersiya bölmələri ayrıca mərhələdir. Agent 8/9/10 başladılmayıb; developer testləri production buraxılış təsdiqi deyil.
