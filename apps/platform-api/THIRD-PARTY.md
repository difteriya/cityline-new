# Üçüncü tərəf asılılıqları

Versiyalar `package.json` və `package-lock.json`-da exact pin edilib. Aşağıdakı lisenziyalar quraşdırılmış paket manifestlərindən yoxlanılıb; bütün lockfile (optional digər platforma binary-ləri daxil) `LICENSE-INVENTORY.json`-dadır. Yeniləmədən sonra `npm run licenses` təkrar edilməlidir. Paket endirilməsi zamanı 0 npm audit vulnerability bildirilib; bu formal AppSec auditi deyil.

| Birbaşa dependency | Versiya | Declared license |
|---|---|---|
| @nestjs/common, @nestjs/core, @nestjs/platform-fastify | 12.1.3 | MIT |
| fastify | 5.12.5 | MIT |
| @fastify/cors | 11.3.1 | MIT |
| @fastify/helmet | 13.2.0 | MIT |
| @fastify/rate-limit | 11.2.1 | MIT |
| better-auth | 1.7.10 | MIT |
| drizzle-orm | 0.45.4 | Apache-2.0 |
| pg | 8.23.1 | MIT |
| reflect-metadata | 0.2.2 | Apache-2.0 |
| rxjs | 7.8.2 | Apache-2.0 |
| zod | 4.6.7 | MIT |
| @electric-sql/pglite (test) | 0.5.10 | Apache-2.0 |
| @types/node (dev) | 26.6.5 | MIT |
| @types/pg (dev) | 8.23.1 | MIT |
| tsx (dev) | 4.23.15 | MIT |
| typescript (dev) | 7.0.2 | Apache-2.0 |
| vitest (test) | 5.0.5 | MIT |

Fastify Nest adapterinin exact 5.12.5 versiyası ilə eyniləşdirilib; fərqli üst-level versiya duplicate type augmentation xətası yaratmışdı.

Transitive lisenziyalar MIT, ISC, Apache-2.0, BSD və MPL-2.0 ailələrindədir; dəqiq paket/lisenziya siyahısına JSON-dan bax. `lightningcss@1.33.0` və platforma binary-ləri MPL-2.0-dır, dev/test toolchain-dən gəlir. Kodları dəyişdirilməyib. MPL kommersiya istifadəsinə icazə verir; həmin kitabxana müştəriyə paylanan paketə daxil edilərsə onun lisenziya bildirişlərini və source əldə etmə məlumatını saxla. Öz tətbiqimiz üçün public lisenziya seçilməyib: private paket `UNLICENSED`-dır; bu, üçüncü tərəf lisenziyalarını ləğv etmir.

Deployment paketi hazırlayan agent shipped asılılıqların LICENSE/NOTICE fayllarını saxlamalıdır. Bu inventar hüquqi rəy və dəyişməz gələcək uyğunluq zəmanəti deyil.

Rəsmi mənbələr: [Better Auth Fastify adapteri](https://better-auth.com/docs/integrations/fastify), [Drizzle adapteri](https://better-auth.com/docs/adapters/drizzle), [Mozilla MPL FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/).
