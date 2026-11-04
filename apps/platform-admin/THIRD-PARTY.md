# Üçüncü tərəf komponentləri

Dəqiq versiyalar package.json/package-lock.json-da sabitdir. `LICENSE-INVENTORY.json` faktiki quraşdırılmış paketlərin adı/versiya/lisenziya/mənbəsini göstərir. 2026-10-17 yoxlaması: 116 paket, məcburi ödənişli servis yoxdur, npm audit 0 məlum zəiflik bildirdi (zəmanət deyil).

Birbaşa runtime: React 19.3.1, ReactDOM 19.3.1, react-router-dom 7.18.4 — MIT. Dev: Vite 8.3.4, Tailwind/@tailwindcss/vite 4.3.3, Vitest 5.0.5, testing-library, jsdom, Prettier — MIT; TypeScript 7.0.2 — Apache-2.0; @types paketləri MIT.

Transitive lisenziyalar: MIT, ISC, Apache-2.0, BSD-2/3-Clause, 0BSD, BlueOak-1.0.0, MIT-0 və CC0-1.0 kommersiya istifadəsinə uyğundur. Lightning CSS və native build artefaktları MPL-2.0-dır: kommersiya istifadəsi mümkündür; covered fayllar dəyişdirilərək paylanarsa MPL mənbə/notice öhdəlikləri saxlanmalıdır. Bu layihədə onlar dəyişdirilməyib, build toolchain hissəsidir. Lisenziya və copyright notice-ləri paylanan dependency paketlərində qorunmalıdır. Açıq mənbə paketlərinin lisenziyası tətbiqin private/UNLICENSED statusunu əvəz etmir.

Test harness backend-in artıq seçilmiş PGlite/Drizzle asılılıqlarını istifadə edir; onların inventarı platform-api/THIRD-PARTY.md-dədir. Heç bir AI/API abunəliyi, trial credit, uzaq font/CDN və ya analytics runtime asılılığı əlavə edilməyib. İkon fontu yoxdur, sadə sistem mətn simvolları və CSS istifadə edilir.
