# Məlumat modeli

Bu, məntiqi modeldir; SQL/Drizzle migrasiyası deyil. Bütün əlaqələr uyğun sahiblik və referens bütövlüyü ilə yoxlanmalıdır.

## Platforma bazası

| Aqreqat | Əsas sahələr / invariant |
|---|---|
| PlatformUser | id, role=superadmin/customer, active; ilk tək sahib superadmin out-of-band bootstrap |
| Customer | id, displayName, contacts, cooperationStatus; şəxslə şirkəti displayName ilə məcburi eyniləşdirmə |
| CustomerMembership | userId, customerId, active; müştəri yalnız əlaqəli layihələri görə bilər |
| Project | id, customerId, name, projectStatus, createdAt, publicUrl, cmsUrl, installationId; əlaqələr təsdiqli origin-lərlə |
| ProjectMembership | userId, projectId, active; customer membership ilə üst-üstə gəlməlidir |
| WorkProposal | customerId, projectId?, description, status, amount?, dates; sifarişə çevrilmə auditli |
| ServiceTerm | projectId, kind=domain/hosting, quotedAmount, startsAt, endsAt; qiymət təklifi avtomatik ödəniş deyil |
| Contract | customerId, projectId?, kind=project/support, privateMediaId, signedAt?, startsAt?, endsAt? |
| SupportAgreement | contractId?, projectId, amountPerPeriod, currency, start/end, billingPeriod=month |
| PaymentScheduleItem | agreementId, dueDate, amountDue, derived balance/settlementStatus və ayrıca isOverdue |
| PaymentReceipt | customerId, receivedAt, amount, currency, manualReference?, permanent recordingId və HTTP idempotencyKey; ödəniş faktı |
| PaymentAllocation | receiptId, scheduleItemId, amount; allocation cəmi receipt-dən çox ola bilməz |
| Adjustment | reason, actor, reversedReceiptId/allocationId; maliyyə tarixi səssiz silinmir |
| IntegrationRegistration | projectId, installationId, pairedOrigins, keyIds, trustEpoch, connectionStatus |
| AuditEntry / Outbox | actor, action, entity ref, event id; secret və müqavilə məzmunu yoxdur |

Fərqli valyutalı ödəniş və qrafik arasında avtomatik çevirmə yoxdur. Artıq məbləğ allocation edilməmiş kredit kimi görünür; mənfi borcla gizlədilmir. Ödəniş düzəlişi tarixi saxlayan reversalla edilir. İş təklifi ilə faktiki qəbul edilmiş ödəniş eyni obyekt deyil.

## Bir layihənin CMS bazası

| Aqreqat | Əsas sahələr / invariant |
|---|---|
| Installation | sabit installationId, projectId binding, schema/release versions, local owner config |
| LocalUser / Session | Better Auth yerli hesabı; session source=local/bridge, bridge subject/epoch provenance |
| ExternalIdentityMapping | issuer + subject + installationId → localUserId; email avtomatik linking deyil |
| BridgeTrust / LaunchTransaction | peer keys/origins/epoch; state, nonce, expiry, consumed marker |
| ContentEntry / Revision | contentType, stable entryId, revisionId, optimistic version, immutable payload |
| Publication | entryId → publishedRevisionId; content data yalnız göstərici dəyişəndə görünür |
| LocaleState | locale, status, sourceRevision; tərcümə mənbəyi dəyişəndə review göstəricisi |
| Media | id, storageKey, visibility, MIME/size/hash, localized alt; publika çıxarılmış variantlar ayrıdır |
| ModuleInstallation / Grant / Activation | quraşdırılmış versiya, yerli qəbul edilmiş imkan, aktiv vəziyyət ayrı |
| Lead | mənbə, əlaqə məlumatları, status, consent/action context; yerli auditli |
| Navigation / Settings | lokallaşdırılan məzmun, ayrıca revision/publication qaydası |
| Outbox / Job | e-poçt, cache invalidation, chatbot index; publish transaction ilə atomik outbox |

Cityline tariff, technicalWork, service, campaign, article, coverageArea və FAQ tipləri `modules/cityline`-a məxsusdur. Çatbot sənədləri/chunks/conversations `modules/chatbot`-a məxsusdur.

Hər CMS bazası bir installation-a məxsusdur. Buna baxmayaraq xarici referenslərdə installationId daşımaq və uyğunluğunu yoxlamaq səhv serverə yazmanı əngəlləyir. Platformanın multi-customer bazasında customer/project sərhədi hər query/command-da serverdə yoxlanır.
