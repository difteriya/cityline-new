# Paylanmış nasazlıqların davranışı

| Nasazlıq | Davranış |
|---|---|
| Platforma dayanır | Yerli giriş/redaktə/publish/sayt davam edir; yeni bridge launch və online layihə kataloqu yenilənməsi işləmir |
| CMS panelində layihə dropdown-u mərkəzə çata bilmir | Yerli təsdiqli kataloq snapshot-u köhnə kimi işarələnir; seçilən hədəfin birbaşa yerli giriş URL-si açılır, avtomatik giriş vəd edilmir |
| Hədəf CMS dayanır | Digər CMS-lər işləyir; panel həmin bağlantını unavailable göstərir, layihə avtomatik silinmir |
| Bridge versiyası/etibar uyğun deyil | Bir klik giriş rədd edilir; yerli login qalır |
| Platformada icazə ləğv edilir, CMS offline-dır | Yeni launch platformada dərhal rədd edilir; CMS-də əvvəl yaranmış bridge sessiyası xəbər gələnədək və ya lokal TTL bitənədək qala bilər |
| CMS-də etibar/mapping ləğv edilir | Həmin etibara bağlı yerli bridge sessiyaları dərhal invalid; yerli password sessiyaları ayrıca hesab siyasətinə tabedir |
| SMTP dayanır | Lead bazada saxlanır; outbox retry edilir; UI e-poçtun getdiyini yalandan bildirmir |
| Chatbot model/index əlçatmazdır | Hazır ssenarilər və müraciət yolu işləyir; uydurma AI cavabı qaytarılmır |
| Cache invalidation/index işi gecikir | Admin pending status görür; revision yoxlaması köhnə canlı tarif qaytarmır; uğurlu publish avtomatik ləğv edilmir |
| Baza yoxdur | Yazı uğurlu göstərilmir; son build/cache ilə saytın nə qədər işləməsi ölçülür, dinamik API-lərə təminat yoxdur |
| Modul owner grant yeniləməsi gəlmir | Qəbul edilmiş yerli grant qalır; yeni icazə uydurulmur |

Timeout/retry cəhdləri məhdud, jitter-lidir; səhv credentials ilə sonsuz retry yoxdur. Ödəniş, publish, pairing və lead kimi mutasiyalar idempotency tələb edir. Queue iki dəfə işləyə bilər; handler-lər eventId və entity version əsasında deduplikasiya edir.

Platforma ləğvinin offline CMS-də anında bilinməsini və tam offline müstəqilliyi eyni vaxtda zəmanət vermək mümkün deyil. Bu tradeoff [giriş müqaviləsində](../contracts/identity-bridge.md) açıq qəbul edilir; maliyyə/status səbəbindən gizli kill switch qoyulmur.
