# Frontend konteksti — Agent 3

## Məhsul sərhədi

Bu tətbiq mərkəzi platformadır. Kontent CMS-i deyil. Müştəri kabinetinə kommersiya məlumatları göndərilmir. Təhlükəsiz avtomatik CMS girişi pending-dir; adi xarici link avtomatik sessiya kimi təqdim edilmir.

## Fayl xəritəsi

- `src/App.tsx`: auth boundary, role-based shell, cursor list, müştəri/layihə formaları, provisioning və yaradılmış hesab ekranı.
- `src/api.ts`: credentialed fetch, safe error mapping, ETag və paginated selector yükləməsi, təhlükəsiz URL yoxlaması.
- `src/guard.tsx`: bir router blocker ilə çox formanın dirty qeydiyyatı, native reload və daxili keçid qorunması.
- `src/format.ts`: numeric dd.MM.yyyy/Asia-Baku tarixi.
- `src/style.css`: isti neytral/tünd sidebar/teal token və responsive sistem.
- `packages/ui/src/index.tsx`: domain-dən asılı olmayan Button, Badge, Field, Notice, native-dialog Confirm.
- `test-support`: explicit test-only PGlite serveri və real proxy HTTP sınağı.

## Routes və məlumat

`/login`, `/projects`, `/projects/new`, `/projects/:id`, `/customers`, `/customers/new`, `/customers/:id`, `/users/:id`. Son customer/users routes yalnız superadmin UI-sində açılır. Backend səlahiyyət yoxlaması əsasdır. User route yalnız yaradılmış hesab cavabından açılır; saxta user directory yoxdur.

Layihə seçimi yalnız URL-dədir; localStorage/sessionStorage/cookie-də seçilmiş layihə saxlanılmır. Məxfi keş persist edilmir. Session actor dəyişəndə Workspace unmount olunur. Route request-ləri AbortController ilə ləğv olunur və əvvəlki path nəticəsi yeni detail kimi göstərilmir. Catalog status xətası ayrıca bildirilir; core list ayrıca işləyir.

`/me` rol qərarı verir. JSON-da auth token tələb olunmur, Authorization və Origin JS ilə qurulmur. `credentials: include`, cache no-store. 401 qorunan sorğuda session sərhədini sıfırlayır; login 401 form xətasıdır. 403/404 ayrı AZ mesajlar; 412 formu silmir, yenidən yükləmə ilə ən yeni versiya alınır. Hazırda konflikt merge UI-si yoxdur.

Yaratma detail-ə keçir; mövcud qeyd save-i yerində qalır. ETag lokal formda yenilənir. H1 və CMS/public linkləri successful response ilə yenilənir. Başqa formadakı unsaved input save zamanı silinmir. Səhifədən çıxışda dirty form varsa təsdiq tələb olunur.

## Sonrakı iş

UI file source importu standalone app üçün Vite alias və TS paths ilə qurulub; gələcək root workspace işi Agent 1-dədir. Agent 5 shared komponentləri istifadə edə bilər, lakin source ownership Agent 3-dədir; CMS biznesini shared UI-yə yerləşdirməsin. Shared CSS hazırda platformanın style.css faylındadır, CMS üçün token/styles extraction ayrıca koordinasiya edilməlidir.

Production PostgreSQL/HTTPS reverse proxy, Agent 9 bridge, Agent 10 müstəqil QA, formal accessibility/performance gate-ləri bu developer təhvilinin hissəsi deyil.
