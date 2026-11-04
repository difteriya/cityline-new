# Agent 1 — təhvil

Tarix: 2026-10-17, Asia/Baku. Scope: arxitektura və müqavilə sənədləri. Status: sənədlər hazırlanıb, runtime implementasiya yoxdur.

## Faktiki başlanğıc

Workspace əvvəl yalnız `.cache` qovluğunu göstərirdi; tətbiq və `.git` görünmürdü. `.cache/skill-review-20261017` upstream nümunələri məhsul tələbi və ya layihə source-u kimi qəbul edilməyib. Git initialize/commit, paket quraşdırma, DB və deployment icrası edilməyib. Başqa agent başlanmayıb.

`architecture-patterns` skill-i oxunub və modular monolit, domain/use-case/adapter sərhədi, source-of-truth ayrılığı tətbiq edilib. Bu iş formal repository threat model və runtime təhlükəsizlik auditi deyil.

## Nəticələr

- [README](../../README.md), [PROJECT](../../PROJECT.md), [AGENTS](../../AGENTS.md): giriş, scope və agent qaydaları.
- [Arxitektura](../architecture/README.md): sərhədlər, məntiqi məlumat modeli, lifecycle/failure, ownership və qəbul qapıları.
- [Müqavilələr](../contracts/README.md): core/API, kontent/builder, bridge və modul/outbox spesifikasiyası.
- [Qərarlar](../decisions/README.md), [şablonlar](../templates/README.md).

## Agent 2-yə input

[Core/API](../contracts/core-api.md), [data model](../architecture/data-model.md) və [G1 meyarları](../architecture/acceptance.md). Əvvəl platforma hesabları, customer/project memberships və kommersiya payload ayrılığı. Ödəniş modeli yalnız sonrakı iş paketində genişləndirilir. Bridge app adapterini Agent 9 ilə uyğunlaşdır; öz token/session protokolunu paralel uydurma.

## Agent 4-ə input

[Kontent](../contracts/content-builder.md), [modul](../contracts/modules-events.md), [müstəqillik](../architecture/lifecycle.md). Əvvəl yerli auth/installation və hub olmadan işlək admin təməli. Content və publish immutable revision pointer modelinə uyğun gəlməlidir. Cityline tiplərini nüvəyə gətirmə.

## Agent 9-a input

[Bridge](../contracts/identity-bridge.md), [failures](../architecture/failures.md), [G2 meyarları](../architecture/acceptance.md). İlk spike: Better Auth yerli session provenance/revoke, real browser state cookie və iki server arasında launch. Bu custom protokol üçün spike, security review və G2 runtime QA bloklayıcıdır; sənədin olması implementasiya təhlükəsizliyini təsdiqləmir. Yerli login əvvəlcədən işləməlidir. Şəbəkə ayrılması testinin nəticəsiz olduğu halda müstəqillik PASS deyil.

## Yoxlama vəziyyəti

| Sahə | Status |
|---|---|
| Sənəd relative link və tələb olunan fayl yoxlaması | PASS: 19 layihə Markdown faylı, 46 yerli keçid, 0 qırıq keçid; .cache xaric edilib |
| Dəqiq dependency versiya/lisenziya uyğunluğu | NOT RUN |
| Auth/bridge/content/module/payment runtime | NOT RUN |
| Cityline crawl/köçürmə və AI hardware ölçümü | NOT RUN |

Məhdudiyyət: request/response müqavilələri bu mərhələdə Markdown-dur, executable schema/OpenAPI deyil. Təyin edilən timeout/TTL defaultları sınaq və security review tələb edir; 'tam təhlükəsiz' iddiası yoxdur. [Açıq seçimlər](../architecture/open-questions.md) növbəti implementasiya paketinin preflight-ıdır.

Yoxlama sübutu: 2026-10-17 workspace snapshot-u, PowerShell ilə bütün layihə `.md` fayllarındakı relative Markdown hədəfləri `Test-Path` ilə yoxlanıb. Məzmun consistency review-da status ayrılığı, offline revoke, module grants və page/tariff restore qaydaları tutuşdurulub; qismən ödəniş ilə gecikmənin eyni vaxtda saxlanması dəqiqləşdirilib. `.git` olmadığından commit ID yoxdur. Bunlar yalnız sənəd yoxlamalarıdır.

Sonrakı backlog: executable contract schema-ları, versiya/lisenziya pin-ləri, real auth/bridge spike, RPO/RTO ölçümü, SMTP konfiqurasiyası və locale SEO sınağı. Bu təhvildə əlavə scope açılmayıb.
