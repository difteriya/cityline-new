# Ayrı quraşdırma və həyat dövrü

## Yeni layihə

Platformada müştəri/layihə qeyd olunur → nüvə/modul/şablon seçilir → versiyalanmış layihə artefaktı hazırlanır → ayrıca baza, media, admin və sayt quraşdırılır → yerli admin yaradılır → istəyə bağlı platforma pairing-i edilir. İlk versiyada hosting hesabına tam avtomatik provisioning yoxdur.

Yerli account bootstrap girişdən əvvəl müstəqil tamamlanmalıdır. Pairing yerli girişin aktivləşməsi üçün şərt deyil. Platformada layihə yaratmaq production-a avtomatik deployment etmir.

## Müstəqil release

Hər quraşdırma CMS core, module, builder schema, DB migration və frontend render uyğunluğu siyahısını saxlayır. Paket versiyaları dəqiq pin ediləndə lisenziya inventarı da hazırlanır. `latest`-dən avtomatik production update yoxdur. Müştərilərin eyni versiyada olması məcburi deyil; bridge API uyğunluğu ayrıca yoxlanılır.

Yeni core/modul əvvəl staging-də backup, migrasiya, smoke test və restore planı ilə sınaqdan keçir. İctimai renderer və CMS schema uyğun gəlmirsə release bloklanır. DB üçün geriyə dönməyən migrasiya varsa əvvəlki app image-ə qayıtmaq təkbaşına rollback sayılmır; restore və məlumat bərpası planı tələb olunur.

## Offboarding

Əməkdaşlıq statusunu bitirmək sadəcə biznes qeydi dəyişir. CMS-ə suspend/delete/license əmri göndərilmir. Support ayrıca aktiv qala bilər. Sahibin girişini ləğv etmək ayrıca açıq təhlükəsizlik əməliyyatıdır: yerli CMS-də bridge mapping/etibar ləğv edilir; yerli admin hesablarının idarəsi davam edir. Müştəriyə host, backup, yerli recovery və release sənədləri təhvil verilə bilər.

## Portativlik

Backup paketinə eyni nöqtəyə aid DB snapshot-u, media, release/migration manifest-i və bərpa təlimatı daxildir. Konfiqurasiya adları sənədləşir; secret-lər ayrıca şifrəli təhlükəsiz kanalla köçürülür. Signing/session açarlarının yeni hostda saxlanması və ya rotasiyası açıq qərardır; default host köçürülməsində bridge sessiyaları ləğv edilir və yenidən pairing təsdiqlənir.

Yeni hosta bərpa əvvəl ayrılmış mühitdə yoxlanır, origin-lər, SMTP, media URL-ləri, indekslər və scheduled job-lar yenilənir. DNS keçidindən əvvəl iki production writer yaranmamalıdır. Platforma olmayanda da yerli admin backup/restore proseduruna çıxış əldə edir.
