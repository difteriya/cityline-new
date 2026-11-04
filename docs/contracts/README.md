# Ortaq müqavilələrin reyestri

Status: **spesifikasiya v1-draft**, executable TypeScript/OpenAPI deyil. Agent 1-in nəzərdən keçirməsi olmadan breaking dəyişiklik edilmir.

- [Core, icazələr və API](core-api.md)
- [Kontent, media, builder və publish](content-builder.md)
- [Platforma–CMS identifikasiya körpüsü](identity-bridge.md)
- [Modullar və hadisələr](modules-events.md)

İmplementasiyada `packages/contracts` bu wire format-ların runtime validation sxemlərini və serializasiya tiplərini saxlayacaq. `packages/cms-sdk` API adapterlərini, `packages/module-sdk` registration interfeyslərini saxlayacaq. Paketlər hazırda mövcud deyil.

Schema versiyası ilə API versiyası fərqlidir. `/api/v1` uyğunluq sərhədidir; `builderSchemaVersion`, modul/core semver və revision identifikatorları onu əvəz etmir. Dəqiq dependency versiyaları hələ təsdiqlənməyib.
