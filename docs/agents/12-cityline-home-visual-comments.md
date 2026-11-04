# Ana səhifə — brauzer şərhləri

updatedAt:2026-10-18 · owner:Cityline · yerli developer qəbul PASS, production deyil.

İnsanın dörd brauzer şərhi: hərəkətli mətn fərqli görünsün/yuxarı margin; mobil header Təklif al → Əlaqə; xidmətlərin bütün ikonları uyğunlaşdırılsın; CMS-də əlavə tarif toggle yaratma imkanı yoxlansın.

## Dəyişikliklər

- modules/cityline/original.css: full-width yaşıl lent əvəzinə açıq yaşıl fonlu, haşiyəli, radiuslu inset rail. Max1272px; yuxarı margin64px, dar mobil breakpoint-də40px. Router/Wi-Fi separator dairəsi, daha yüngül mətn, hover pause; əvvəlki reduced-motion animation:none qorunur. CMS-dən gələn marquee title dəyişmir.
- home-blocks.tsx: köhnə dekorativ şəkil əvəzinə project SVG separator; aria-label-li region, dublikat hərəkətli mətn aria-hidden olaraq qalır. Köhnə asset silinmir.
- service-icons.tsx: project-owned stroke SVG-ləri: router/Wi-Fi, play monitor/IPTV, antenna TV, telefon, server rack. CDN/icon font/asılılıq yoxdur. home-content-blocks.tsx-də ServicesBlock slug ilə seçir; həm public, həm CMS branded preview eyni komponenti istifadə edir. Unknown service slug üçün router fallback var. Digər xidməti kodun sərhədi dəyişmir.
- apps/cityline/src/components/Header.tsx: header və mobil dialog CTA labels[locale].contact istifadə edir (AZ Əlaqə, RU Контакты, EN Contact), eyni /<locale>/elaqe keçidi. Biznes tarif kartındakı Təklif al dəyişmir — şərh məhz header düyməsinə aid idi.

## Tarif toggle araşdırması

Read-only real CMS: Tariflər → Internet200 formunda sürət, qiymət, Növ:internet/tv, açıqlama, şərt və optional kart qeydləri var; əlavə toggle/option list sahəsi yoxdur. Source: content.ts Tariff.category union internet|tv; cms-seed validator eyni iki növü qəbul edir; TariffCards TV label/switch-i statik qurur; tariff-options.tvBundleFor eyni downloadMbps üçün tək published TV bundle qaytarır. CMS mövcud internet/TV qiymətlərini dəyişir, yeni custom toggle yaratmır. “Növ”ə başqa string yazmaq UI-də mümkün olsa da backend validator onu qəbul etmir. Yoxlama adı altında yeni toggle, pricing qaydası və saxta data yaradılmayıb. İnsan yalnız hazır imkanı soruşduğundan əlavə məhsul scope-u/DifCMS asılılıq işi açılmadı. Gələcəkdə Cityline-a məxsus option/pricing modeli və uyğun CMS forması ayrıca işlənə bilər.

## Qəbul və məlumat təsiri

| Yoxlama | Nəticə |
|---|---|
| TypeScript | PASS |
| Mövcud unit/SSR/integration | PASS39/39 |
| CMS host build | PASS;190 modules,727.12kB JS/gzip219.95kB. Mövcud use-client/chunk warning-lər qalıb, exit0 |
| Desktop1395 | PASS5 service SVG, marquee64px margin/max1272px, horizontal overflowfalse |
|615px | PASS Əlaqə header CTA,64px actual gap, marquee110px height, overflowfalse |
|390px | PASS40px top margin,335px content width (scrollbar/gutters daxil),5 SVG, overflowfalse |
| Mobil dialog | PASS CTA Əlaqə; ilkin reload-dan dərhal sonra click hydration-dan əvvəl idi, dialog açılmadı. Fresh DOM ilə client hazır olduqdan sonra eyni normal düymə açdı, bağlandı |
| Published data baseline | PASS home draft/public exact migrated baseline + digər30 publication dəyişməz |
| Bu dəyişiklikdən sonra tam Next production build/HTTP/media suites | NOT RUN; vizual scope üçün TS/39SSR/browser/CMSbuild icra edildi |
| Müstəqil QA, production deploy/PG/real CWV | NOT RUN |

Baza, media, revision, tarif qiyməti və package version dəyişməyib; DifCMS0.1.6 qalır. API15180/CMS81738/Next21063 preview prosesləri saxlanıb, restart yoxdur. Müvəqqəti viewport override resetdir. Browser sübutları .cache/screenshots/cityline-marquee-615.png, cityline-marquee-refresh-desktop.png və cityline-service-icons.png. Node24.15.0/npm11.12.1, Vite8.3.4/Next16.4.2.

Root Git deyil, commit yoxdur. apps/cityline/SOURCE-SNAPSHOT.json bütün app/module source hash-lərini, bu işin docs/package konteksti 12-cityline-home-visual-comments.snapshot.json-u saxlayır. Sirlər/.data/.cache/node_modules/build snapshot-a daxil edilmir. Rollback sadəcə həmin dörd source faylındakı vizual dəyişiklikləri geri qaytarmaq və yeni service-icons.tsx importlarını çıxarmaqdır; DB migrasiyası/data rollback tələb etmir. Başqalarının dəyişikliklərini geri qaytarma.
