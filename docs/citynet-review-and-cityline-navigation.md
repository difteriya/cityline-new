# Citynet araşdırması və Cityline tətbiqi

2026-10-17. Mənbələr brauzerdə desktop və mobil görünüşdə yoxlanılıb: [ailə ana səhifəsi](https://www.citynet.az/), [biznes ana səhifəsi](https://www.citynet.az/business), [biznes tarifləri](https://www.citynet.az/business/corpo-tarifs). Heç bir müraciət göndərilməyib və şəxsi məlumat daxil edilməyib.

## Müşahidələr

Citynet yuxarı sətirdə fərdi/biznes istiqamətlərini ayırır; aktiv istiqamətin menyusu və əsas çağırışı dəyişir. Fərdi tərəfdə tarif, kampaniya və dəstək daha çox yer tutur; biznesdə tarif, xəbərlər və əlaqə saxlanılır. Desktop-da ikinci menyu səhifə sürüşəndə də görünür. Mobil menyuda da auditoriya seçiminə çıxış var.

Fərdi tariflər ayrıca kartlardır. Hər kartın TV və telefon seçimi müstəqildir. Yoxlamada birinci kartda TV seçimi aylıq məbləği dəyişdi, qonşu kartın seçimi dəyişmədi. Biznes kartları isə hazır rəqəmsal qiymətdən çox fərdi təklifə yönəlir. Təklif axınında şirkət/ünvan, paket və əlaqə məlumatları bölünür; məlumat daxil etmədən forma müşahidə edilib. Bunlar Citynet-in öz təklifləridir, Cityline üçün qiymət və ya xidmət sübutu deyil.

## Cityline üçün tətbiq olunan istiqamət

| Hissə | Qərar |
|---|---|
| Brend | Cityline loqosu, Space Grotesk, yaşıl rənglər və orijinal ana səhifə bölmələri saxlanılır |
| Auditoriya seçimi | Yuxarı sətirdə Ailə üçün → `/az`, Biznes üçün → `/az/biznes`; RU/EN keçidlərində dil saxlanılır |
| Ailə tərəfi | Orijinal menyu və kampaniya alt menyusu; internet kartlarında TV seçimi |
| Biznes tərəfi | Ayrıca CMS səhifəsi; daha qısa menyu və əlaqəyə aparan Təklif al keçidi |
| Qiymətlər | Mənbə Cityline tarif səhifəsindən gələn altı CMS rekordu; internet və internet+TV məbləği ayrı saxlanılır |
| Tərcümə | Kontent təsdiqlənənədək AZ fallback; RU/EN fallback səhifələri noindex və AZ canonical |

TV seçimi paket rekordunu dəyişir; sabit əlavə haqq hesablanmır. Eyni sürətdə TV rekordu yoxdursa və ya seçim qeyri-müəyyəndirsə switch deaktivdir. Üç tarifə qədər müqayisə seçilmiş paketlərin cari məbləğini göstərir. Telefon addon-u üçün Cityline qiyməti təsdiqlənmədiyindən telefon switch-i əlavə edilmir.

Biznes səhifəsi yeni istifadəçi tələbinə əsaslanan kompozisiyadır; WordPress-dən köçürülmüş mövcud səhifə kimi təqdim edilmir. Mətn və bölmələr CMS builder-də dəyişdirilir. Hazırda təklif çağırışı işlək əlaqə səhifəsinə aparır; form göndərişi varmış kimi uğur göstərilmir.

## Növbəti məhsul təklifləri

1. Biznes müraciətində şirkət adı, xidmət ünvanı, əlaqə telefonu və istənilən xidmətlər; ailə müraciətində daha qısa forma. Göndəriş seçilmiş paket və qiymət revision-unu daşımalıdır. Mövcud leads/admin/e-poçt tələbinə ayrıca icra mərhələsində bağlanmalıdır.
2. Biznes üçün SLA, statik IP, ayrılmış xətt və korporativ paket kartları yalnız şirkətin real imkan və şərtləri təsdiqlənəndən sonra əlavə edilsin.
3. Naviqasiya və menyu redaktoru gələcək generic DifCMS işidir; Cityline-a məxsus mətn və linklər nüvəyə daxil edilməsin. İstiqamətlər ayrıca CMS quraşdırması tələb etmir.
4. Ödəniş keçidi dəqiq Cityline ünvanı ilə təsdiqlənəndə aktivləşsin. Citynet-in ödəniş ünvanları və şəkilləri kopyalanmır.

Cari test/inteqrasiya nəticələri ayrıca handoff sənədində saxlanılır. Bu araşdırma production buraxılış təsdiqi deyil.
