# Arxitektura xəritəsi

Bu sənədlər normativ layihə qərarlarıdır; çalışan sistem barədə iddia deyil.

- [Sərhədlər və mənbə sahibliyi](boundaries.md)
- [Məlumat modeli](data-model.md)
- [Həyat dövrü, ayrılmış hosting və bərpa](lifecycle.md)
- [Nasazlıq davranışı](failures.md)
- [Agent sahibliyi və ardıcıllıq](agent-ownership.md)
- [Qəbul meyarları](acceptance.md)
- [Açıq seçimlər və ölçüləcək məsələlər](open-questions.md)
- [Qərarlar reyestri](../decisions/README.md)
- [Ortaq müqavilələr](../contracts/README.md)

Məntiqi axın: platforma → təhlükəsiz keçid → konkret CMS-in yerli sessiyası. Sayt → öz CMS API-si. Backend daxilində framework-siz domain/use case və port-adapter sərhədi saxlanılır. Hər kontent moduluna ayrıca servis tələb edilmir; ilkin CMS modular monolitdir.
