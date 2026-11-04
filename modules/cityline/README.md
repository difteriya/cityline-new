# Cityline kontent modulu

`content.ts` framework-siz typed tarif/texniki iş modeli və repository portudur. `cms-seed.ts` sabit UUID, typeKey, slug, localized title, JSON payload və `localeApprovals` ilə 30 ilkin entry verir. `contentDefinitions` trusted backend definition contract-na uyğundur: label, builder, builderRegistry, defaultPayload, validate, fields. Nüvə Cityline qaydası import etmir; installation composition root modulu inject edir. Default payload yalnız yeni draft formasıdır, yayımlanmış tarif deyil.

8 type: `cityline.page`, `tariff`, `technical-work`, `post`, `service`, `campaign`, `category`, `site-settings`. Page/post/service/campaign payload `builderPage` exact v1 JSON saxlayır. Post kateqoriyaları local UUID ref array-dir. Yeni content type paneldə kod generasiyası ilə yaradılmır. Əhatə tipləri yoxdur.

`blocks.ts` altı trusted Cityline renderer manifest-i verir. Tarif section dataBindings `tariff1..6` → `cityline.tariff` local UUID-ləridir; qiymət page revision-da kopyalanmır. Runtime app adapter published tariff revision ID-sini resolver-ə verir. Page rollback tarixdəki qiyməti qaytarmır. Category/service/campaign list-ləri də published snapshot-dan gəlir. Unknown/unresolved block/entry report publish/index hazır sayılmır.

Validation: integer download/upload, AZN integer minor string, category enum, real calendar/date-range/status, category UUID, telefon/mail, təhlükəsiz HTTPS external URL və local media path. TV paketləri mənbədə upload rəqəmi vermədiyindən null saxlanılır; UI upload uydurmur. General internet tarifləri mənbədəki simmetrik sürəti saxlayır. Source snapshot/provenance app qovluğundadır, qiymət authority `/tarifler/`dir.

`cms-preview.tsx` və scoped CSS yalnız project CMS entry üçündür; `cms-main.tsx` public API-dən məlumat oxuyur. Project backend registration/entry CRUD/publish/ETag və generic CMS builder integration koordinatorun işidir, Agent 7 core source dəyişdirməyib. Module standalone npm dependency yaratmır; host React/renderer instance istifadə edir.

Miqrasiya və rollback: source records JSON deterministik lokal converter-dən gəlir. İlk seed-dən qabaq backup, entry ID/slug conflict check, revision və locale approval yoxlaması tələb olunur. Təkrar seed published redaktələri overwrite etməməlidir. Agent 7 ayrıca SQL migration yazmayıb. `installed/granted/active` lifecycle ilə seed/publish ayrı əməliyyatlardır; mərkəzi auth və kommersiya serveri runtime şərti deyil.

Tam məhsul üçün qalanlar: module business RU/EN translation projection, yeni media upload/lifecycle, lead/SMTP, production DB/HTTPS/backup restore və müstəqil QA. Canlı builder/CMS testinin keçməsi bu qapıları əvəz etmir.
