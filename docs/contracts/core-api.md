# Core və API v1

## Dəyərlər

- `id`: server-generated opaque UUID string; API istehlakçısı UUID sıralanmasına və məzmununa güvənmir. Ayrı `customerId`, `projectId`, `installationId`, `localUserId`, `platformUserId` sahələri bir-birinin yerinə qəbul edilmir.
- `timestamp`: UTC RFC3339 string, məsələn `2026-10-17T10:00:00Z`. UI default `Asia/Baku`; saxlanmış dəyər dəyişmir. Ödəniş son günü kimi təqvim tarixləri ayrıca `YYYY-MM-DD` və agreement timeZone ilə saxlanır.
- `Money`: `{ amountMinor: "12500", currency: "AZN" }` — integer minor-unit onluq string, JS float deyil. Valyutanın minor unit metadata-sı seçilən dəstəklənən valyutalar üçün sabitdir. Faiz/digər dəqiq ölçülər decimal string kimi ayrıca typed sahədir. Fərqli valyutalar birbaşa toplanmır.
- `locale`: `az | ru | en`; primary `az`, admin `az`. Hər field `requestedLocale`, `resolvedLocale`, `isFallback` provenance verə bilər.
- İctimai URL/redirect origin-ləri explicit konfiqurasiya olunur. İstifadəçi daxil etdiyi server URL-si backend-in istənilən IP/host-a sorğu göndərməsi üçün icazə deyil.

## Statuslar

| Domen | Dəyərlər və qayda |
|---|---|
| Cooperation | `active`, `support`, `ended`; support müqaviləsi ayrıca saxlanır, status CMS əmri deyil |
| Project | `planned`, `in_progress`, `review`, `live`, `archived`; archived saytın avtomatik söndürülməsi deyil |
| Proposal | `draft`, `sent`, `accepted`, `rejected`, `completed`, `cancelled` |
| SupportAgreement | `draft`, `active`, `ended`; bitmə səbəbi və tarix ayrıca |
| Schedule settlement | `pending`, `partial`, `paid`, `cancelled`; allocations və ləğv faktından hesablanır |
| Schedule timing | ayrıca `isOverdue` boolean: qalıq > 0, cancelled deyil və dueDate agreement timezone-da keçib; partial və overdue eyni vaxtda ola bilər |
| Lead | `new`, `in_progress`, `completed` |
| Translation | `missing`, `draft`, `ready`, `needs_review` |

Status keçidləri actor, timestamp, əvvəl/sonra dəyəri ilə audit olunur. Platforma statusları yerli auth/module capability statuslarına çevrilmir.

## İcazə modeli

Platforma `superadmin` bütün platforma obyektlərinə çıxır; default yalnız sahib hesabıdır. `customer` öz active membership-lərinə aid `project.list`, `project.view`, `project.launch` imkanları alır. Müştəri endpoint-lərinin ayrıca allowlist DTO-su yalnız id/name/publicUrl/cmsUrl/connectionSummary verir. Maliyyə sahələri ümumi DTO-dan sonradan silinməklə qorunmur.

CMS-də ilkin `admin` rolu kontent, media, lead, yerli admin və icazəli modul activation idarə edir. Platforma rolları yerli rola avtomatik miras deyil; active mapping və yerli grant tələb olunur. Özünü son işlək yerli recovery adminindən məhrum etmə cəhdi ayrıca qorunur. Hesab deaktivləşməsi həmin hesabın sessiyalarını invalid edir.

## HTTP müqaviləsi

- Prefix `/api/v1`; JSON UTF-8; request body runtime schema validation; bilinməyən təhlükəli input rədd edilir, entity mass assignment yoxdur.
- `401` giriş yoxdur; `403` məlum, icazəsiz əməliyyat; başqa müştəriyə aid identifikator üçün `404` istifadə olunur; daxili audit real səbəbi saxlayır.
- `409` revision/idempotency conflict; `412` If-Match uyğunsuzluğu; `422` validation; `429` limit; `503` asılılıq unavailable. Secret/internal stack müştəriyə çıxmır.
- Error envelope: `{ error: { code, message, requestId, fieldErrors? } }`. `code` stabil machine string-dir; UI AZ lokal mətn göstərə bilər. Field error `{ path, code, message }`.
- Siyahı: `{ items, page: { nextCursor, hasMore } }`; opaque cursor scope/filter/sort-a bağlıdır. Default limit 25, max 100. Stabil sıralama `createdAt,id`; bütün query-lərdə auth scope tətbiq olunur.
- Yaratma: `201`; update `200`; delete `204` və ya domain qaydasına uyğun auditli arxiv. Tarixli maliyyə faktları hard-delete edilmir.
- GET yan təsirsizdir. Cookie auth dəyişiklik sorğularında CSRF/origin qorunması; CORS yalnız allowlist. File upload body istisnası ayrıca limitlidir.

## Nümunə endpoint ailələri

| Platforma | CMS |
|---|---|
| `/customers`, `/projects`, `/customer/projects` | `/content-types`, `/entries`, `/media`, `/settings` |
| `/proposals`, `/contracts`, `/support-agreements` | `/entries/{id}/revisions`, `/entries/{id}/publish`, `/entries/{id}/restore` |
| `/schedule-items`, `/payment-receipts`, `/allocations` | `/modules`, `/modules/{id}/activation`, `/leads` |
| `/projects/{id}/launch/start` | `/integrations/platform/*` |

Bu ailələr route ownership-ni müəyyənləşdirir; auth kitabxanasının endpoint-ləri yoxlanılmadan eyniadlı xüsusi auth route yazılmır. Dəqiq request/response sxemləri implementasiyadan əvvəl Agent 1 koordinasiyasında executable müqaviləyə çevriləcək.

## Təkrar sorğu və paralel redaktə

Ödəniş, allocation, lead create, publish, pairing mutasiyaları `Idempotency-Key` qəbul edir. Key `(actor, operation, installation/project scope)` üzrə unikal və payload hash-ə bağlıdır. Eyni key/fərqli payload `409`; eyni key/eyni payload eyni nəticədir. Payment receipt permanent business dedup saxlayır; digər əməliyyatlarda minimum 24 saat result retention, UI key-ni pending müddətində dəyişmir. HTTP retry DB transaction-ı iki dəfə fakt yaratmır.

Platformada receipt scope-u `customerId`-dir, allocation scope-u konkret receipt və agreement/schedule əlaqəsidir; bu scope project-i olmayan support uçotunu da əhatə edir. HTTP key ilə nəticə keşindən ayrı, qəbul edilmiş receipt-in `recordingId`-si (UI-nin bir ödəniş yaratma cəhdi üçün saxladığı UUID) customer üzrə daimi unikal qalır. Əgər bank/qəbz reference verilibsə customer+reference ayrıca unikal yoxlanır. Fərqli recordingId və reference-siz əl ilə yenidən daxil edilmiş faktın eyni real pul olması məbləğ/tarixdən avtomatik nəticə çıxarılmır; xəbərdarlıq və admin review tələb olunur. Dublikat düzəlişi auditli reversal ilə edilir.

Redaktə GET nəticəsi `version` və ETag verir. Mutasiya `If-Match` tələb edir, yoxdursa `428`; uyğunsuzdursa `412` və ya ayrıca business conflict `409`. Son yazanın səssiz qalib gəlməsi yoxdur. Transaction sərhədində yoxlama təkrarlanır.
