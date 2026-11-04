# Renderer konteksti

updatedAt:2026-10-17; owner:Agent6; scope:SSR safe versioned JSON public renderer/model; snapshot:[SOURCE-SNAPSHOT.json](SOURCE-SNAPSHOT.json). Developer verified, release NOT RUN.

`src/model.ts`: exact Page/Section/Locale/typedlocalref interfaces, controls/manifests, registryvalidation, strict pagevalidation/import/export, URLallowlist, localefallback/report, immutable add/reorder/duplicate. Own schema executable app-localdır; rootcontracts/sharedSDK deyil. BuilderSchemaVersion1 contractfield qorunub. Visibility{desktop,mobile}, binding{kind:local-entry,typeKey,entryId} conservativeapp-local shape README-dədir. v1 bütünsections required; unknownpreserve+publishfalse. Versions auto-upgrade edilmir; core migrations[] boşdur.

`src/Renderer.tsx`: semantic Reacttext render, PageRenderer validationboundary, SectionView trustedvalidatedsection API, renderReport defensivevalidation-before-traversal, locale/dependency hints. Core headingPolicy hero-h1(firsthero only) /external-h1, FAQdetails/summary. No editor or browserAPI import. Dataresolve onlyexplicitpurecallback, missingref placeholder and renderReportcanPublishfalse. Dependencyversions hostcachekey inputudur; page revision bu payload-da yoxdursa uydurulmur. Resolver must be pure and stable, errors/freshness/auth hostresponsibility-dir. Unknown custom renderer diagnostics never removes JSON.

`src/style.css`: local systemfonts, desktop/mobile600px visibilitytokens, 3featurecards responsive1column, noassetfetch. CSS responsivehide auth deyil; HTMLpubliccontent qalır. `src/index.ts` public exports. Production dependencies yalnız Reactpeer; ReactDOM+Vitest+Types+TS devtestdir. Public host onlyrenderer import edəndə dnd-kit/builder bundle-a düşmür.

`test/renderer.test.ts`26tests; `test/registry.test.ts`4tests. Puremodel add/reorder stableid/deepduplicate, JSONroundtrip, localizedfallback/nonmutation/optionalempty/adminapproval, unknownversionslossless, URLallowlist positive/negative, XSS/entity/prototype/JSONsize/depth/shape/refbinding/sectionlimits, SSR deterministicDOM firsth1/externalh1/semanticFAQ, visibilitytoken+Reactescape, unresolveddata and explicitdependencyversions, malformedSSR reports, duplicate registry and customcodefirstextension controls.

## Final developer results

WindowsNode24.15.0/npm11.12.1; React19.3.1/ReactDOM19.3.1/@types19.3.0; TS7.0.2/Vitest5.0.5. `npm test` PASS30/30,2files;18:23:40AsiaBaku,463ms. `npm run build` PASS TSdeclaration emit; typecheck passes samecompiler. Inventory87locked/43installed/6direct,0review. License inventory exactpins/installedLICENSEhash+lockintegrity. No runtime editor/dnd dependency in package.json/output imports.

Initial renderer26/26PASS, expandedregistry30/30PASS; parentreview renderReportprevalidation/multiplehero/registrycollision handled before final suite. Full productionPG/HTTPS/media/Citylinetariffs/contentrevisionpublish/SEOroute/Agent10QA NOTRUN. Npmadvisoryaudit NOTRUN. ParentCUA buildertest evidence recordedseparately, not independent QA.

No DB/schema/data migration; no generatedHTMLstorage/scripts/CSSeditor. Rollback prior compatiblelibrary+verifiedJSON backup. Version migration requires explicit deterministictransform,testandbackup; no automatic migration exists. Source snapshot excludes node_modules/dist/cache/secrets. Secrets/config not required. No otherareas modified.

Parent CUA PASS: builder render-only/desktop-mobile preview, desktopactual plus mobilepreview stackedcards and mobilehidden section invisible,390viewport nohorizontaloverflow. Root `.cache/screenshots/page-builder-desktop.png`/`page-builder-mobile.png`. Actual SSR tests30/30 + browserrender evidence productionSEO/independentQA təsdiqi deyil.
