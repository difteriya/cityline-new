# Modul və hadisə müqavilələri

## Modul manifest-i

Kod deposunda hazırlanan modul manifest-i minimum bunları daşıyır:

| Sahə | Qayda |
|---|---|
| `moduleId`, `version`, `license` | Stabil namespaced ID, semver, seçilmiş versiyanın kommersiya lisenziya qeydi |
| `coreCompatibility`, `sdkCompatibility` | Uyğun versiya intervalı; major uyğunsuzluq reject |
| `dependencies`, `optionalDependencies` | Explicit versions; cycle və unavailable dependency activation-ı bloklayır |
| `contentTypes` | Kodda schema, field, permissions və migration registrasiyası |
| `migrations` | Ardıcıllıq/checksum, forward və rollback/restore qeydi; yenidən icra dedup |
| `adminRegistration` | Route/form/list slot-ları və required permissions |
| `renderRegistration` | Component IDs, schema versions, server renderer və editor adapter refs |
| `events`, `jobs`, `settingsSchema` | İnput/output sxemləri, lokal queue və secret olmayan parametrlər |
| `activationHooks`, `deactivationPolicy` | Yan təsirlər, dependency/preflight və məlumat retention qaydası |

Manifest executable artefaktın təsviridir; CMS-ə arbitrary ZIP/remote script yükləyib işlətmək ilk versiyada yoxdur. Quraşdırılma developer release prosesidir. Migrasiyalar request zamanı təsadüfi işlədilmir.

## Quraşdırma, icazə, aktivlik

`installed` kodun/DB uyğunluğunun mövcudluğudur. `granted` sahibin modul activation-a icazəsinin yerli qəbul edilməsidir. `active` müştəri admininin o imkanın işləməsini seçməsidir. Activation üçün üçünün uyğunluğu + dependencies + local admin capability yoxlanır. Default grant yoxdur.

Owner grant snapshot: `grantId, installationId, moduleId, allowedVersionRange, allowedCapabilities, grantVersion, issuedAt, issuerKeyId, signature`. Platformaya qoşulu mühitdə qeyd edilmiş sahib açarı ilə imzalanır; müstəqil ilk quraşdırmada operatorun auditli yerli provisioning-i alternativdir. CMS qəbul edilən grant/version-u saxlayır. Grant-ın normal istifadəsi üçün online check və işləməyi dayandıran müddət bitməsi yoxdur.

Bu grant lisenziya DRM-i deyil: host sahibi fayl və bazanı idarə edir. Məqsəd admin UI/API sərhədidir. Müştəri admini grant genişləndirə, yeni modul kodu quraşdıra və versiya intervalından kənara çıxa bilməz. İmzalı yeniləmə yalnız bağlı trusted issuer-dən qəbul edilir; köhnə grant replay-i monotonic version ilə rədd olunur.

Əməkdaşlığın bitməsi/depair accepted grant-ı silmir. Ayrı açıq grant-withdraw əməliyyatı gələcək activation-ı dayandırır; artıq işləyən modulu/data-nı səssiz söndürmür. Aktiv modulu söndürmək yerli adminin ayrıca təsdiqli əməliyyatıdır. Kritik təhlükəsizlik düzəlişi lisenziya yoxlaması deyil, bildirilən release prosesidir.

Deactivation səhifələrdə çatışmayan renderer və dependency nəticələrini əvvəl göstərir; required renderer pozulursa rədd edilir. Məlumat default saxlanır. Data purge ayrıca backup, explicit təsdiq və migrasiya planı tələb edir.

## Yerli hadisələr və outbox

Envelope: `eventId, eventType, schemaVersion, installationId, aggregateId, aggregateVersion, occurredAt, correlationId, payload`. Event payload minimum məlumatdır; secret, payment sənədi, lead şəxsi məlumatının lazımsız surəti yoxdur.

`content.published`, `content.unpublished`, `media.publication.changed`, `tariff.published`, `lead.created`, `module.activation.changed` yerli CMS hadisələridir. `payment.recorded`, `membership.revoked`, `project.updated` platformaya məxsusdur. Adların eyni olması bazaların və event stream-in bir olması demək deyil.

Domain transaction + outbox yazısı atomikdir. pg-boss dispatcher transaction commit-dən sonra işləyir. Çatdırılma at-least-once-dur; handler `(eventId, handlerKey)` dedup edir. Köhnə aggregate version yenisini overwrite etmir. Retry məhdud, poison işlər diaqnostik/dead-letter statusuna keçir. Operator retry şəxsi payload-u loga çıxarmır.

Default broker/queue hər installation daxilindədir; bütün CMS-ləri mərkəzi queue-ya bağlamaq olmaz. Cross-server mesajlar yalnız identity-bridge-in məhdud inteqrasiya endpoint-ləridir; bütün kontent və lead event-ləri platformaya ötürülmür. Offline mərkəz yerli e-poçt/cache/index işlərini dayandırmır.

Chatbot indeksində published revision və embedding model versiyası saxlanır; unpublish/silinmə çıxarılma yaradır. Qiymət cavabı embedding snapshot-undan deyil, canlı yerli published tariff portundan alınır. Module webhook/remote fetch ayrıca gələcək scope-dur, manifest-ə arbitrary network capability verilmir.
