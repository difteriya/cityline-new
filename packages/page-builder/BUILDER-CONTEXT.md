# Builder frontend konteksti

updatedAt:2026-10-17; owner:Agent6; scope:reusable flat-section editor + isolated RAM showcase; snapshot:[SOURCE-SNAPSHOT.json](SOURCE-SNAPSHOT.json). Developer verified; release NOT RUN.

## Source xəritəsi

- `src/Builder.tsx`: controlled PageBuilder, component palette, handle-only dnd-kit sensors, sortable list, canvas, localized inspector, history, strict import/manual export və native remove dialog. Bir mount bir page draft-dır. Browser persistence, remote API və credentials yoxdur.
- `src/history.ts`: pure immutable history; 60 snapshots, per-focus field typing coalescing; canceled drag/noop history dəyişmir. IDs həmişə payload-dan gəlir.
- `src/main.tsx`: yalnız disposable development showcase. Stable sample page/section UUID, AZ generic text, heç bir real qiymət/customer/credential yoxdur. Production library entry deyil.
- `src/index.ts`: reusable API export. `dist/` ESM/declarations; `preview-dist/` showcase build. Renderer file dependency source sibling-dır, əvvəl renderer build edilməlidir.
- `src/style.css`: warmwhite/navy/teal idarə. family, system fonts/local CSS. Three pane desktop; 900px altında inspector aşağı, 580px altında stacked. Canvas mobile preview390 maxwidth with local card/visibility overrides; actualviewportmediaquery-dən asılı qalmır.
- `src/Builder.test.tsx`, `src/history.test.ts`: component/model tests. Dialog showModal/close yalnız jsdom testdə polyfill edilir; real brauzerdə native modal qalır.

## İnteqrasiya invariantları

Page payload [rendererREADME](../page-renderer/README.md)-də exact fields ilədir. Existing Agent4 API entry CRUD/publish implementasiya etmir; burada save/publish endpoint uydurulmayıb. Host `value/onChange` saxlayır, real save təsdiqini `savedValue` ilə verir, auth/ETag/conflict/routeguard/backendvalidator özü təmin edir. Client canPublish struktur flag-dır. Dirty true məlumat bazasına yazılma iddiası deyil; UI açıq RAM/reloadreset bildirir. JSON ixracı download-dur, save baseline-i süni dəyişmir. Xaricdən yeni value gələndə history reset olur. Natamam typing state lossless qalır, strict import yalnız validrequiredJSON və safe unknown components qəbul edir.

Locale dəyişməsi struttura/ID-yə toxunmur, localizedProps yalnız seçilmiş dil patch edilir. Null/missing AZfallback, optionalempty intentional, requiredempty invalid. RU/EN fallback copywrite edilmir. Unknown components/versions storedJSON qalır, editor/renderdiagnostic və canPublish=false verir. Extensions onlytrusteddeveloper source; registryduplicate override rədd edilir. No richtext/Lexical, no nested/sharedsections, bindingeditUI/mediaauthoring yoxdur.

## Developer sübutu

Windows; Node24.15.0/npm11.12.1; React/DOM19.3.1, Types19.3.0, Vite8.3.4, TS7.0.2, Vitest5.0.5, core6.3.1/sortable10.0.0/utilities3.2.2 dnd-kit. Exact installed metadata/license verified. Inventory146locked/102installed/15direct,0review; filelinked ownrenderer external dependency deyil. npm audit NOT RUN. Build/test subprocess + uncached npm access sandbox escalation ilə, globalconfig dəyişdirilmədən quraşdırılıb.

| Yoxlama | Nəticə |
|---|---|
| Final typecheck/build | PASS — 2026-10-17, finaltests-dən sonra; tsc/Vite27modules + tsc librarydeclarations |
| Final npm test | PASS — 12/12,2files;18:23:42,4.40s |
| Preview production payload | JS296.08kB/gzip93.94kB;CSS11.07kB/gzip2.92kB; includes React+editor+dnd+renderer showcase |
| Licenseinventory | PASS —146locked/102installed/15direct,0review |
| Parent realbrowser | PASS — actual pointerpaletteFAQadd, pointer+keyboardreorder, AZ/RU preservation, duplicate/removeconfirmcancel, undo/redoIDs, actualJSONdownload/filechooserimport, mobilepreviewvisibility/cards,390viewport nooverflow, Space/Esc cancel-nohistory |
| Agent10 independent QA, axe/Lighthouse | NOT RUN |
| CMS API/database save/publish/production migration | NOT IMPLEMENTED / NOT RUN |
| Production PG/HTTPS/SSO/fullSEO/twodeployments | NOT RUN |

Component cases: palette accessible click, lossless fieldtyping +undo/redo, locale preservation/fallback/null/optionalempty, duplicate stable/newIDs, up/down alternative, nativeconfirmcancel/deletefocus, renderonlypreviewreturn, unknownpayload no onChange sideeffect, keyboardlift/Esc canceledhistory+focus, visibility, filesize rejection, savedValue dirtyreset. Pure history tests immutabledeepcopy/coalescing/redo invalidation/60cap. Actual keyboard arrow reorder/pointerdrag/responsive exportimport need parent browser evidence.

Initial test9/11PASS (2FAIL accessible name whitespace/status ambiguity test selectors); corrected explicit palette labels/status targeting and final12/12PASS. Initial build CSS module declarations missing fixed vite/client reference. Initial root command/npm attempt withoutrootmanifest failed; build now runs app-local. No failed check labeled PASS. Final runtime source built/tested before snapshot; later docs/inventory-only changes do not change runtime.

No migration/DB data change. Manual exportJSON backup before switching package versions. Rollback compatible source/release + priorJSON, no automatic migrator. Secrets not required. Keep development5373 server for coordinator, only ownsession43868 may be controlled. Existing platform/CMS preview/accounts untouched. No gitinit/commit, no other agent launched.

Koordinatorun actual CUA desktop/mobile şəkilləri: root `.cache/screenshots/page-builder-desktop.png` və `.cache/screenshots/page-builder-mobile.png`. 390px viewport document scrollWidth375 (no horizontal overflow). Vite build/HMR zamanı gözlənilən RAM reset görüldü; exportJSON import ilə draft bərpa edildi. Bunlar developer browser sübutudur, Agent10 müstəqil QA deyil. Klaviatura actual Space→ArrowUp→Space bölmə2-ni1-ə, pointer1-i2-yə köçürdü; canceled Space→Escape ID-ləri və cleanhistoryni saxladı.
