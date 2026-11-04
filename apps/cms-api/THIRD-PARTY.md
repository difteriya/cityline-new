# A1 CMS asılılıqları və lisenziyalar

updatedAt:2026-10-17; owner:Agent4; scope:exact-pinned CMS dependencies; sourceCommit/snapshot:[SOURCE-SNAPSHOT.json](SOURCE-SNAPSHOT.json); status:license-metadata-verified.

App private `UNLICENSED`-dir; açıq mənbə kitabxanalarının lisenziyaları ayrıdır. Yalnız pulsuz və commercial istifadəyə uyğun kitabxanalar seçilib. Ödənişli API, trial kredit və cloud service məcburi deyil. Bu, hosting/SMTP/backup resurslarının pulsuzluğu vədi deyil.

| Asılılıq | Exact versiya | Installed package lisenziyası |
|---|---|---|
| @nestjs/common, @nestjs/core, @nestjs/platform-fastify |12.1.3|MIT|
| fastify |5.12.5|MIT|
| @fastify/cors |11.3.1|MIT|
| @fastify/helmet |13.2.0|MIT|
| @fastify/rate-limit |11.2.1|MIT|
| better-auth |1.7.10|MIT|
| drizzle-orm |0.45.4|Apache-2.0|
| pg |8.23.1|MIT|
| reflect-metadata |0.2.2|Apache-2.0|
| rxjs |7.8.2|Apache-2.0|
| zod |4.6.7|MIT|
| @electric-sql/pglite (test-only) |0.5.10|Apache-2.0|
| @types/node (dev) |26.6.5|MIT|
| @types/pg (dev) |8.23.1|MIT|
| tsx (dev) |4.23.15|MIT|
| typescript (dev) |7.0.2|Apache-2.0|
| vitest (dev) |5.0.5|MIT|

`npm run licenses` exact root pins-i package-lock və installed package.json ilə müqayisə edir. [LICENSE-INVENTORY.json](LICENSE-INVENTORY.json) bütün locked transitive/optional OS packages-in SPDX metadata-sını, direct package source repository metadata-sını və installed LICENSE/NOTICE fayllarının hash-lərini saxlayır. Runtime üçün optional OS paketlərin hamısı quraşdırılmır. Yenidən distributsiya zamanı kitabxanaların lisenziya/notice fayllarını artefaktda saxla. MIT/ISC/BSD notice və Apache-2.0 notice/patent şərtlərini nəzərə al.

Drizzle0.45.4 npm paketinin kökündə LICENSE faylı yoxdur; installed/locked metadata Apache-2.0 göstərir və [exact0.45.4 upstream LICENSE](https://github.com/drizzle-team/drizzle-orm/blob/0.45.4/LICENSE) ayrıca yoxlanıb. Distribution zamanı upstream Apache-2.0 mətnini də qorumaq lazımdır. Inventory-də həmin direct package üçün boş license-file siyahısı bu packaging faktını dürüst saxlayır.

Vitest5.0.5 → Vite8.3.4 → lightningcss1.33.0 dev/test zənciri və optional native paketlər MPL-2.0-dır. Pulsuz commercial istifadə uyğundur; həmin komponentlərin MPL notice/source availability öhdəlikləri distribution-da qorunmalıdır, dəyişdirilmiş covered source olduqda onun MPL şərtləri ayrıca tətbiq edilir. Burada onların source-u dəyişdirilməyib. Dev/test asılılıqları production runtime paketi kimi yayımlanmamalıdır.

İlkin inventory228locked paket üçün0naməlum/yeni review ehtiyacı göstərdi; bu hüquqi məsləhət və universal audit deyil. App license ailələrini allowlist ilə izləyir, yeni/naməlum SPDX fail edir. Locked transitives rootun exact pin-lərindən ayrıca lockfile integrity ilə saxlanır. Npm audit/security-advisory və production supply-chain review bu lisenziya yoxlaması ilə eyni gate deyil və bu paketdə ayrıca icra edilməyib.

PGlite test engine Apache-2.0 package-dir və PostgreSQL komponentlərini daşıyır; embedded paketdəki notices distribution-da qorunmalıdır. Production ayrıca PostgreSQL server/operator işi tələb edir. Yeni runtime modul asılılığı bu inventara explicit daxil edilmədən əlavə edilməməlidir.
