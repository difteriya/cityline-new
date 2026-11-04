# AI kontekst və təhvil şablonları

Bu şablonlar gələcək layihəyə uyğun doldurulur. Sənədlər yeni AI sessiyasına istiqamət verir; tam söhbət yaddaşı və ya faktiki kodun əvəzi deyil. Hər sənədin əvvəlində `updatedAt`, `owner`, `scope`, `sourceCommit/snapshot` və `status` olmalıdır. Secret dəyərlər heç bir bölməyə daxil edilmir.

## PROJECT.md şablonu

1. Müştəri/layihə məqsədi və confirmed scope.
2. Hosting sərhədləri, origin-lərin secret olmayan konfiqurasiya adları.
3. Capability reyestri: planned / specified / implemented / verified / blocked; sübut yolu.
4. Core/module/frontend/schema/migration versiyaları və last-tested version.
5. Hazır işlər, qalan işlər və risklər.
6. Backend/frontend/QA/handoff sənəd keçidləri.

## Backend kontekst şablonu — docs/context/backend.md

- Domain və ownership; source-of-truth.
- Kontent tipləri, invariantlar və migrations applied siyahısı.
- API/schema müqaviləsi versiyası; auth/permissions və bridge mapping nöqtələri.
- Publish, media, outbox/jobs və failure davranışı.
- Local setup/seed/backup əmrləri: yalnız real yoxlandıqdan sonra; hər əmrin nəticə və mühiti.
- Secret adları və təhlükəsiz təchiz mexanizmi; dəyərlərsiz.
- Son testlər: suite, commit, versiyalar, status, evidence.
- Bilinən boşluqlar və növbəti təhlükəsiz addım.

## Frontend kontekst şablonu — docs/context/frontend.md

- Route/səhifə xəritəsi və project context qaydası.
- Design token/component mənbəyi, editor/public bundle sərhədi.
- Content bindings və locale/fallback/SEO qaydaları.
- Data fetch/cache/invalidation və server xətalarının davranışı.
- Əlçatanlıq, responsive və preview qaydaları.
- Son browser/viewport/build versiyaları və ölçülmüş test nəticələri.
- Qalan UI işləri, reproducible qüsurlar və screenshot sübutları.

## Agent handoff şablonu — docs/agents/NN-name.md

- Tapşırıq, ownership, dəyişdirilmiş fayllar.
- Qərarlar və təsirlənən müqavilələr.
- Tətbiq edilmiş capability-lər; yalnız sənədləşdirilənlər ayrıca.
- Last-tested commit/snapshot, dependencies/runtime versiyaları.
- PASS / FAIL / BLOCKED / NOT RUN cədvəli; evidence paths.
- Migrasiya/rollback və konfiqurasiya adları.
- Digər agentə verilən konkret input/output və pending məsələlər.
- Sonrakı addım və tələb olunan ayrıca scope.

## QA nəticəsi şablonu — docs/qa/report-YYYY-MM-DD.md

`caseId | commit/snapshot | environment/versions | steps | expected | actual | status | evidence | severity | owner`

Fail üçün təkrar addımlar və düzəlişdən sonrakı retest olur. Keçməyən test silinmir, səbəbsiz skip və success screenshot sübut sayılmır. Loglarda cookie, token, real şəxsi məlumat və secret yoxlanıb redaktə edilir.
