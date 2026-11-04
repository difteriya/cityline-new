# Agent sahibliyi və mərhələlər

Agent 1–3-ün ilkin iş paketləri, Agent 4-ün A1 yerli CMS auth/installation/reyestr təməli, Agent 5-in yerli CMS giriş/admin/settings interfeysi və Agent 6-nın müstəqil builder/renderer paketləri tamamlanıb. [Agent 2 təhvili](../agents/02-platform-api.md), [Agent 3 təhvili](../agents/03-platform-admin.md), [Agent 4 təhvili](../agents/04-cms-api.md), [Agent 5 təhvili](../agents/05-cms-admin.md) və [Agent 6 təhvili](../agents/06-page-builder.md) developer yoxlamalarını və NOT RUN qapılarını göstərir. Agent 7 Cityline saytını hazırlayıb; koordinator content/revision/publish API-si, CMS UI builder inteqrasiyası və standart widget-ləri tamamlayıb. [Cari inteqrasiya](../agents/07-cms-integration.md). Agent 8/9/10 başlanmayıb. Aşağıdakı bölgü və mərhələlər onların avtomatik başladılması üçün icazə deyil.

| Agent | Sahibliyi | Asılılıq / nəticə |
|---|---|---|
| 1 Arxitektura | Kök AGENTS/PROJECT/README; docs/architecture, decisions, contracts, templates; gələcək packages/contracts, cms-sdk, module-sdk; ortaq root/lockfile koordinasiyası | Müqavilələr və handoff; bu mərhələdə yalnız Markdown |
| 2 Platforma backend | apps/platform-api; öz sxem/migrasiya/unit testləri; docs/agents/02-platform-api.md | Agent 1; bridge adapter nöqtəsi Agent 9 ilə; biznes bazası |
| 3 Platforma UI | apps/platform-admin, packages/ui; docs/agents/03-platform-admin.md | Agent 1/2; müştəri kabineti və superadmin |
| 4 CMS backend | apps/cms-api; nüvə sxem/migrasiya/unit testləri; docs/agents/04-cms-api.md | Agent 1; nüvə, yerli auth/content və bridge adapter nöqtəsi |
| 5 CMS UI | apps/cms-admin; docs/agents/05-cms-admin.md | Agent 1/3/4; builder-i Agent 6-dan inteqrasiya edir |
| 6 Builder | packages/page-builder, packages/page-renderer; docs/agents/06-page-builder.md | Agent 1/4/5; nüvədən asılı olmayan renderer |
| 7 Cityline | apps/cityline, modules/cityline; öz migrasiyaları/testləri; docs/agents/07-cityline.md | Agent 4/5/6; Cityline kontenti və SEO |
| 8 Chatbot | modules/chatbot; öz migrasiyaları/testləri; docs/agents/08-chatbot.md | Agent 1/4/7/9; published data portu |
| 9 İnfrastruktur/bridge | infra, packages/identity-bridge, docs/deployment; docs/agents/09-infrastructure.md | Agent 1/2/4; protokol, deploy/backup; app fayllarını app agenti dəyişir |
| 10 QA | tests/qa, tests/integration, tests/e2e, docs/qa; docs/agents/10-qa.md | Əvvəl meyarlardan plan; sonra real app/infra sınağı |

Hər agent öz sahəsinin test və sənədlərini saxlayır. Agent 10 app kodunu test keçsin deyə dəyişmir. Ortaq UI-ni Agent 3 idarə edir; CMS UI agenti ehtiyacı razılaşdırır. Paylaşılan müqavilə dəyişiklikləri Agent 1-dən keçir. Eyni root lockfile paralel redaktə edilmir.

## Ardıcıllıq

1. **A0 — hazırkı scope:** arxitektura, müqavilə spesifikasiyası, qəbul ssenariləri və AI kontekst şablonları. Runtime yoxdur.
2. **A1 — ayrıca icazədən sonra:** Agent 1-in workspace/executable müqavilə təməli; Agent 2 platforma auth/customer/project; Agent 4 yerli auth/installation. Agent 3/5 yalnız razılaşdırılmış müqavilə və təməldən sonra başlayır. QA ayrıca başlatma icazəsi ilə meyarları plana çevirir.
3. **A2:** Agent 9-un auth/bridge spike-ı, iki müstəqil deployment; Agent 2/4/3/5 inteqrasiyası. Aşağıdakı ilkin gate keçmədən CMS həcmi genişləndirilmir.
4. **A3:** CMS content/locale/media/revision; paralel platforma kommersiya hissələri. Agent 6 hazır bölməli builder.
5. **A4:** Agent 7 Cityline/köçürmə/SEO, Agent 8 chatbot və resurs sınağı.
6. **A5:** Agent 9/10 bərpa, müstəqillik və buraxılış qapıları.

## İlk işlək handoff

Superadmin Fəridəni və dörd layihəni yaradır → Fəridə yalnız öz layihələrini görür → Cityline-a bridge giriş → ayrıca local login → platforma söndürüləndə local edit/publish → başqa müştəriyə API giriş rədd edilir. Platforma yaratma/giriş/scope və CMS local login təməlləri developer testləri ilə yoxlanıb. Local edit/publish developer mühitində hazırdır; bridge hələ NOT IMPLEMENTED; tam handoff və production müstəqillik sınağı NOT RUN-dır.
