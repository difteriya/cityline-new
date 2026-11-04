# Hazır bölməli səhifə qurucusu

2026-10-17 yeniləməsi: CMS content/draft/revision/publish API-si, canlı builder inteqrasiyası və 20 yeni standart widget hazırdır. Cari composition, başlatma və test sübutları üçün [CMS inteqrasiya sənədini](../../docs/agents/07-cms-integration.md) oxuyun. Aşağıdakı A1/Agent 6 qeydləri əvvəlki təhvil sərhədini göstərir.


Agent 6 · 2026-10-17 · private app-local package. Müstəqil controlled React kitabxanası və onu göstərən development səhifəsidir. CMS API, local hesab, database, publish və ya autosave bağlantısı yoxdur. Preview məlumatı yalnız RAM-dadır; reload sıfırlayır. Davamlı əl ilə saxlama JSON faylı ixrac/idxalıdır. Production buraxılış deyil.

## Quraşdırma və preview

Windows Node 24.15.0 / npm 11.12.1 ilə yoxlanıb. Əvvəl sibling renderer-i, sonra builder-i hazırlayın; root workspace/lock yoxdur:

```powershell
cd packages/page-renderer
npm ci --ignore-scripts --no-audit --no-fund --cache .cache/npm
npm run build
cd ../page-builder
npm ci --ignore-scripts --no-audit --no-fund --cache .cache/npm
npm run build
npm test
npm run dev
```

Development preview yalnız `http://127.0.0.1:5373`, strict port. Mövcud 4100/5173/4200/5273 serverlərinə toxunmur. `preview-dist/` showcase SPA-dır, CMS admin deyil. `dist/` real reusable ESM + declaration kitabxanasıdır. Son CMS app-in bundler-i kitabxana asılılıqlarını resolve edir; React/ReactDOM peer olaraq eyni nüsxə istifadə edilməlidir. Bundle-da secret/font/CDN/fetch yoxdur. React 19.3.1, Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5 exact pinned.

## Agent 5 inteqrasiyası

```tsx
import { PageBuilder } from '@cityline/page-builder';
import '@cityline/page-builder/style.css';
import '@cityline/page-renderer/style.css';

// value yalnız bu CMS entry draft-ına aid JSON-dur.
<PageBuilder
  value={draft}
  savedValue={lastConfirmedSavedDraft}
  onChange={(page, meta) => setDraft(page)}
  onDirtyChange={setDirty}
/>
```

`value: Page` parent-controlled yeganə mənbədir. `onChange(Page, ChangeMeta)` immutable JSON və `{dirty,source,canPublish}` qaytarır. source edit/add/reorder/duplicate/remove/import/undo/redo-dur. canPublish yalnız client struktur yoxlamasıdır, backend hüququ/transaction deyil. `savedValue` son **həqiqətən** təsdiqlənmiş save nəticəsi olduqda verilir; dəyişdikdə dirty yenilənir. Verilmirsə mount-dakı dəyər baseline-dır. Host xaricdən yeni draft verəndə history sıfırlanır. Natamam typing state onChange-da itmir; renderer validation diagnostics göstərə bilər. İdxal strict olduğundan natamam required mətnli JSON qəbul edilmir; əvvəl tələb olunan sahələri tamamlayın.

Future CMS adapter üçün host məsuliyyəti: authenticated local entry/revision load, AbortSignal/cancel, safe error mapping, expected revision/ETag ilə save, 412 conflict-də draft qoruma, yerli icazələr, backend eyni validation, persisted locale approval və source revision invalidation, publish/outbox. Bu capability-lər hazır Agent 4 API-də yoxdur və burada endpoint adı uydurulmayıb. Host save UI/route guard əlavə etməli, uğurlu save-dən sonra savedValue verməlidir. Builder özü şəbəkə və storage yaratmır.

## Redaktə və əlçatanlıq

Beş core bölmə: hero, plain text, üç feature card, iki FAQ, CTA. Palette click/handle drag; section handle ilə pointer/touch (7px activation), keyboard Space → ArrowUp/Down → Space, Escape cancel. Up/down düymələri alternativdir. Touch action yalnız tutacaqda none-dur, digər sahələr scroll edilir. Aktiv seçim siyahı/inspektorda, canvas click ilə dəyişir; stable id canvas `data-selected-section` və renderer `data-section-id` atributlarındadır. Remove native modal təsdiq istəyir, cancel Escape mümkündür; siləndən sonra fokus bölmə başlığına qayıdır. Undo/redo 60 snapshot, bir field fokusunda typing bir tarix addımıdır; dragcancel/noop addım yaratmır. Duplicate deep copy və yeni UUID-dir.

AZ/RU/EN bir struktur paylaşır. Dil dəyişəndə yalnız həmin localizedProps redaktə edilir. Null/missing AZ fallback-dir, inputda placeholder/hint ilə göstərilir, tərcüməyə kopyalanmır. Optional açıq boş string qəsdən boşdur; required boş mətn valid deyil. Shared URL props lokalizə olunmur. Text plain textdir, Lexical/rich text və arbitrary HTML yoxdur. DataBindings schema/render support var, bu ilkin UI binding authoring paneli yaratmır.

Unknown component/version lossless saxlanır, diaqnostika görünür, validation canPublish=false. Migration avtomatik yoxdur. Trusted code-first `extensions` manifest+render qəbul edir, palette və inspector ondan yaranır; renderer API-sində yazılıb. Bu UI-dən kod yükləmək deyil.

## Yoxlama və sərhədlər

`npm run typecheck`, `npm run build`, `npm test`, `node scripts/inventory.mjs`, `node scripts/source-snapshot.mjs`. Developer nəticələri [BUILDER-CONTEXT](BUILDER-CONTEXT.md) və [handoff](../../docs/agents/06-page-builder.md)-dadır. Build renderer-dən sonra aparılmalıdır.

JSON max 256 KiB, 60 flat section, 12 recursive levels, hər string max 12,000 simvol. Structured payload allowlist, UUID, safe URI, unsafe HTML və prototype açarları path diaqnostikası ilə yoxlanır. İdxal mövcud RAM draft-ını əvəz edir; undo ilə geri alınır. Export filename sanitization istifadə edir, DB backup deyil. İstifadəçi şəxsi/secret məlumatı mətnə yazarsa fayla da çıxar; alət secret saxlamaq üçün deyil.

Migration/production məlumat təsiri yoxdur. Rollback uyğun əvvəlki package artefaktına qayıtmaqdır; manual JSON backup saxlayın. Existing production content migration, database save/publish/media, SSO, complete SEO routing, Agent 10 QA, production PostgreSQL/HTTPS NOT IMPLEMENTED / NOT RUN. Responsive hide auth nəzarəti deyil. Bu package Cityline xüsusi qiymət və kommersiya qaydası daşımır.
