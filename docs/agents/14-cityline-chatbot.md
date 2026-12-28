# Cityline ssenarili çatbot

updatedAt:2026-12-28 · owner:Cityline · status: yerli developer yoxlaması PASS; production deyil.

## Scope

Sual-cavab faylındakı 81 giriş üzrə ssenarili bot. AI modeli, embedding, operatorla canlı çat və billing sorğusu yoxdur. Vidcet yalnız AZ səhifələrdə görünür: RU/EN cavablar yoxlanmayıb.

- `modules/chatbot/content.ts`: iki CMS kontent növü, validasiya və ilkin məlumat. `knowledge.json` yalnız ilkin məlumatdır, sayt onu birbaşa oxumur.
- `matcher.ts`: ASCII-yə çevirmə, sinonimlər, şəkilçi/yazı səhvi dözümlülüyü, çəkili uyğunluq. Yeni danışıq variantları CMS-də yazılır.
- `engine.ts`: cavab, düymələr. Zəif uyğunluqda təxmin etmir: variant təklif edir və ya CL_080 qaytarır.
- `shared.ts`: brauzerə düşən yeganə hissə; cavablar və uyğunluq serverdə qalır.
- `apps/cityline`: `ChatWidget`, `POST /api/chat`, `POST /api/chat/callback`.

## CMS-dən idarəetmə

- **Chatbot parametrləri** (bir yazı): açıq/bağlı, başlıq, salamlama, düymə yazısı, ilk düymələr, dörd rəng, sol/sağ tərəf, geri zəng forması. Rəng `#RRGGBB` mətnidir; generic CMS-də rəng seçici sahə növü yoxdur (DifCMS işi). Üzərindəki yazının rəngi oxunaqlılığa görə avtomatik seçilir.
- **Chatbot cavabları**: "AZ başlıq" sualın özüdür. Variantlar və növbəti düymələr hər sətirdə bir dənədir; düymə cavabın qısa adı və ya sualı ilə tapılır, tapılmayan ad göstərilmir. Ad dəyişəndə ona istinad edən sətirlər də dəyişməlidir.
- Tarif qiyməti `{internet_tarifleri}` kimi yer tutucularla yazılır. Naməlum yer tutucu saxlanmır.
- Əvvəl saxla, sonra yayımla. Saytda 3 saniyəyə qədər gecikmə ola bilər: 113 yazı 3 API səhifəsidir, API limiti isə 120 sorğu/dəqiqədir, ona görə yaxın vaxtdakı sorğular bir oxunuşu bölüşür (`repository.ts`).
- Parametrlər yayımlanmayıbsa vidcet görünmür.

Mövcud bazaya köçürmə: CMS API-ni dayandır, kökdən `npx tsx apps/cityline/scripts/apply-chatbot.ts` işlət, API-ni başlat. Skript bazanın surətini çıxarır, yalnız çatışmayan yazıları əlavə edir, mövcud redaktələrə toxunmur.

## Qaydalar

- CL_001/002/003/017 qiymətləri yalnız published CMS tariflərindən gəlir. CMS əlçatan deyilsə qiymət deyilmir, digər ssenarilər işləyir. Kampaniya, Smart Home və əlavə TV qiymətləri statik mətndir.
- Geri zəng yalnız `CITYLINE_CHAT_CALLBACK_FILE` (mütləq yol) verildikdə açılır və uğur mesajı yazıldıqdan sonra göstərilir. Dəyişən yoxdursa bot ad/nömrə istəmir, telefon nömrəsini verir. Mövcud JSONL saxlanması development üçündür: `.data/` git-ə düşmür.
- Söhbət mətni serverdə saxlanmır və loglanmır; brauzerdə `sessionStorage`-dədir. Kart nömrəsi aşkarlananda cavab verilmir.
- Eyni origin, 4 KB və proses daxili sorğu limiti var. Çox instance və ya proxy arxasında ortaq limiter lazımdır.

## Yoxlama

Unit/SSR 55/55, public HTTP 9/9, typecheck PASS. Bazanın surəti üzərində: köçürmə 82 yazı, təkrar işləmə 0; CMS UI-də səhv rəngin rəddi, qaralama/yayım, yeni cavab yaratma və saytda görünməsi PASS. Production build (sayt və CMS admin) PASS; `next start` üzərində HTTP 9/9 və brauzer yoxlaması PASS, yerli PGlite CMS ilə. NOT RUN: ekran oxuyucu, müstəqil QA (G5-01, G5-02), real müştəri sualları ilə ölçmə.

## Production-dan əvvəl

Müraciətlərin təyinatı (CMS paneli və ya e-poçt), saxlanma müddəti və məxfilik mətni; bilik bazasındakı mübahisəli şərtlərin təsdiqi (500 Mbps, dost bonusunun aktivləşməsi, tələbə endiriminin TV-yə aidliyi, statik IP, əlavə TV).

SQL migrasiyası yoxdur, yalnız kontent yazıları əlavə olunur. Geri dönüş: CMS-də "Chatbot saytda görünsün" işarəsini götürüb yayımlamaq; tam geri dönüş üçün API dayandırılmış ikən skriptin yaratdığı surəti bərpa etmək (sonrakı redaktələr itir).

## Next.js 16.5.3

2026-12-28: `next` 16.4.2 → 16.5.3 (npm audit: 16.0.0–16.4.4 aralığında 7 advisory). Sonra: audit 0, typecheck PASS, unit 50/50, HTTP 9/9 dev serverdə. `LICENSE-INVENTORY.json` yenilənməyib: lokal `@swc/core` WASM əvəzləməsi inventarı təhrif edərdi; təmiz quraşdırmada `npm run licenses` işlədilməlidir. Production build PASS (lokal WASM əvəzləməsi ilə; təmiz quraşdırmada təkrarlanmalıdır).
