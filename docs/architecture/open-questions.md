# Təhlükəsiz defaultlar və ölçüləcək məsələlər

Əvvəl cavablandırılmış məhsul sualları yenidən soruşulmur. Aşağıdakılar implementasiya sübutu və ya operator qərarı tələb edir.

| Mövzu | Hazırkı default | İmplementasiyadan əvvəl / zamanı tələb olunan sübut |
|---|---|---|
| Auth versiyaları | Better Auth, ayrıca local session store | Nest/Fastify adapter, CMS session provenance və immediate revoke spike-ı; dəqiq pin edilmiş versiyalar |
| Bridge | Custom məhdud birdəfəlik launch; local mapping | Real browser state/SameSite, replay transaction və key rotation testləri; təhlükəsizlik review |
| Sessiya müddəti | Bridge absolute 8h/idle 30m | Kitabxananın real davranışı; UX və offline revoke tradeoff-u göstərilir |
| Local password siyasəti | Müstəqil recovery, active local account | Session TTL, recovery e-poçtu/alternativ operator proseduru, son adminin qorunması |
| Modul icazələri | Davamlı local grant, yoxdursa deny | Provisioning trust key sahibliyi və grant registry prototipi |
| Avtomatik sayt yaratma | Paket/config seçimi + developer deployment | Hosting/Docker imkanları; production auto-provision scope deyil |
| Publish ardıcıllığı | Entry-level atomik; multi-entry release yoxdur | Tarif/cache/version uyğunluğu; əlaqəli kampaniya publish checklist |
| AI modeli | Lokal Qwen/Ollama, paid API yoxdur | CPU/RAM/GPU, AZ/RU/EN qiymətləndirməsi, gecikmə/concurrency; zəifdirsə əvvəl ssenari fallback |
| SMTP | Mövcud xidmət/adreslə self-configured SMTP | Çatdırılma, retry və SPF/DKIM/DMARC operator imkanları; pulsuz zəmanəti yoxdur |
| Backup | Ayrı saxlanma + restore sınağı | RPO/RTO və retention hosting resurslarına görə təsdiqlənir; indi rəqəm zəmanəti yoxdur |
| Lead/chat tarixçəsi | Minimum lazım olan məlumat | Retention, silinmə və məxfilik mətnləri istifadəyə verməzdən əvvəl müəyyən edilir |
| Versions/licenses | Stack ailələri seçilib, versiya təsdiqlənməyib | Hər asılılıq/model və transitive lisenziya kommersiya istifadəsi üçün yoxlanır |

Şəxsi credentials, production access və ya real müqavilə faylı bu sənədlər üçün tələb olunmur. Mövcud cityline.az kontent inventarı və WordPress export-u burada icra edilməyib; əvvəlki danışıq qeydləri tam crawl sübutu deyil.
