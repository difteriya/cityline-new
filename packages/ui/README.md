# Ortaq UI komponentləri

Agent 3 ownership. `src/index.tsx` domain-siz React komponentləri verir: Button, Field (native label), Notice (status/alert), Badge, Confirm (native dialog focus/cancel).

Hazırda platform-admin source-level `@ui` alias istifadə edir; root workspace/package release hələ yoxdur. CSS class müqaviləsi platform-admin/src/style.css-dədir; CMS paneli əlavə ediləndə style/token extraction Agent 3 ilə koordinasiya edilməlidir. Burada auth, customer/project və Cityline business logic saxlanılmır.

React peer asılılığıdır, ayrıca node_modules/bundle yaradılmayıb. Nümunə istifadəsi və komponent testləri apps/platform-admin daxilindədir.
