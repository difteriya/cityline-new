# Sistem sərhədləri və mənbə sahibliyi

## Məhsul sərhədi

Platforma biznes münasibətlərinin və layihə kataloqunun mənbəyidir. CMS yerli kontent, identifikasiya və aktiv imkanların mənbəyidir. Platforma CMS bazasına qoşulmur. CMS platformanın bazasına qoşulmur. Yalnız versiyalı, autentifikasiya olunmuş API müqavilələri ilə lazımi minimum məlumat ötürülür.

| Məlumat | Əsas mənbə | Replika / ötürülmə |
|---|---|---|
| Müştəri, müqavilə, support, təklif, pul uçotu | Platforma bazası | Müştəri kabinetinə/yerli CMS-ə kommersiya sahələri verilmir |
| Layihənin sahib müştərisi və platforma görünürlüğü | Platforma | CMS-də yalnız quraşdırma/inteqrasiya identifikatoru |
| Yerli admin, şifrə, sessiya, yerli icazə | Konkret CMS | Şifrə/session cookie başqa serverə ötürülmür |
| Mərkəzi istifadəçi və layihə təyinatı | Platforma | Bridge üçün stabil subject; CMS ayrıca mapping və grant saxlayır |
| Quraşdırılmış modul və versiya | CMS release artefaktı + yerli reyestr | Platformaya istəyə bağlı status məlumatı |
| Modul aktivləşdirmə səlahiyyəti | Yerli qəbul edilmiş owner grant | Platforma sahibi bağlı mühitdə grant verə bilər; offline davamlıdır |
| Aktiv modul vəziyyəti | CMS bazası | Mərkəz ancaq status soruşa bilər, əsassız dəyişə bilməz |
| Səhifə, media, tərcümə, revision | CMS | Published API və yerli renderer |
| Tariflər və chatbot qiymətləri | CMS-in yerli published tarif xidməti | Səhifə/builder tarif ID-yə istinad edir, surət qiymət saxlamır |
| Müraciətlər və chatbot söhbətləri | Yerli layihə | SMTP göndərişi; platformaya avtomatik surət yoxdur |
| Layihə keçid kataloqu | Platforma; CMS-də son təsdiqlənmiş minimum snapshot | Snapshot heç bir CMS-də giriş səlahiyyəti vermir |

## Kod sərhədləri

`packages/contracts`: serializasiya olunan tiplər/sxemlər və versiya razılaşmaları; biznes xidmətləri və ORM modelləri yoxdur.

`packages/cms-sdk`: frontend və inteqrasiya üçün typed API adapterləri; secret və baza bağlantısı daşımır.

`packages/module-sdk`: kontent/admin/render/migrasiya qeydiyyatı interfeysləri; məhsula aid kontent daxil etmir.

`packages/identity-bridge`: SSO etibarı və mesaj yoxlamaları. Better Auth-u əvəz edən ikinci sessiya sistemi deyil; valid girişdən sonra yerli Better Auth sessiyasını adapter vasitəsilə yaradır.

Domain portları in-memory adapterlə unit test edilə bilər. Real baza və serverlərarası sərhədlər ayrıca inteqrasiya testini tələb edir.

## Təhlükəsizlik sərhədi

Mərkəzi superadmin olmaq konkret CMS-də avtomatik universal admin olmaq deyil: ilk qoşalaşdırmada yerli səlahiyyətli admin sahibin bridge subject-ini ayrıca əlaqələndirir. Müştəri hesabının platformada görünməsi də yerli səlahiyyət yaratmır. Hədəf CMS hər launch və sorğuda öz hesabının aktivliyini, mapping-i və yerli grant-ı yoxlayır.

İstifadəçi brauzerindən gələn layihə ID-si etibarlı sayılmır. Serverdə cari sessiyadan icazə çıxarılır. Platforma müştəri endpoint-ləri maliyyə obyektlərini serializasiya etmir; sadəcə UI-də gizlətmək kifayət deyil.
