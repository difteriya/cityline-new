# Qərarlar reyestri

Qəbul tarixi: 2026-10-17. Status: məhsul səviyyəsində təsdiq olunmuş istiqamət; texniki parametrlər implementasiya sınağı tələb edir.

| ID | Qərar | Səbəb və nəticə |
|---|---|---|
| ADR-001 | Platforma və hər layihə CMS-i ayrıca deploy/baza/auth | Hub olmadan redaktə/publish; əlavə ops/backup məsuliyyəti |
| ADR-002 | CMS modular monolit + framework-siz use case sərhədi | Flexible modullar; lazımsız distributed service mürəkkəbliyi yoxdur |
| ADR-003 | Yerli hesablar + ayrıca məhdud bridge | Şifrə paylaşmadan keçid; offline revoke gecikməsi açıq tradeoff |
| ADR-004 | Owner grant yerli qəbul edilir, online license yoxlaması yoxdur | Əməkdaşlıq bitdikdə işləmə davam edir; root operatora qarşı DRM deyil |
| ADR-005 | Kodla kontent tərifi + öz builder-i | AI repo workflow; Payload/Puck asılılığı yoxdur; sərbəst nested editor sonradır |
| ADR-006 | Immutable revision + explicit publish/restore | Draft/public ayrılır; page rollback live tariff-i səssiz dəyişmir |
| ADR-007 | Pul minor-unit string; timezone UTC + Asia/Baku UI | Float hesab xətası və host timezone asılılığı yoxdur |
| ADR-008 | Yalnız pulsuz commercial-compatible komponentlər, lokal AI | Paid API yoxdur; hardware keyfiyyət/performans riski ayrıca ölçülür |

Yeni qərarda problem, nəzərdən keçirilən variantlar, seçim, nəticələr, geri dönüş/migrasiya təsiri və test sübutu yazılır. Bu reyestrdəki stack qərarı yoxlanmış dəqiq paket versiyası demək deyil. Formal ayrıca repository threat model auditi aparılmayıb.
