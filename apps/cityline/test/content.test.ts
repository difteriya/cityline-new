import test from "node:test";
import assert from "node:assert/strict";
import {
  tariffs,
  selectComparison,
  technicalWorks,
} from "../../../modules/cityline/content.ts";
import {
  migrationEntries,
  contentDefinitions,
  stableId,
} from "../../../modules/cityline/cms-seed.ts";
import {
  validatePage,
  coreManifests,
} from "@difcms/page-renderer";
import { citylineManifests } from "../../../modules/cityline/blocks.ts";

test("TV prices can be edited without inventing an unknown upload speed",()=>{
  const definition=contentDefinitions.find(d=>d.typeKey==='cityline.tariff')!;
  assert.equal(definition.fields.find(f=>f.key==='uploadMbps')?.required,false);
  for(const entry of migrationEntries.filter(e=>e.typeKey==='cityline.tariff'&&e.payload.category==='tv')) {
    assert.equal(entry.payload.uploadMbps,null);
    assert.doesNotThrow(()=>definition.validate({...entry.payload,amountMinor:'3275'}));
  }
});
test("tariff card notes accept optional translations and reject malformed or oversized data", () => {
  const definition = contentDefinitions.find(d=>d.typeKey === "cityline.tariff")!;
  const entry = migrationEntries.find(e=>e.typeKey === "cityline.tariff")!;
  assert.doesNotThrow(()=>definition.validate({...entry.payload,cardNote:"Qeyd",cardNoteRu:"Примечание",cardNoteEn:"Note"}));
  for (const key of ["cardNote","cardNoteRu","cardNoteEn"]) {
    assert.equal(definition.fields.find(f=>f.key === key)?.kind,"textarea");
    assert.throws(()=>definition.validate({...entry.payload,[key]:{az:"wrong shape"}}));
    assert.throws(()=>definition.validate({...entry.payload,[key]:"x".repeat(2001)}));
  }
});
import {
  pageSeo,
  escapeXml,
  safeJson,
  siteOrigin,
} from "../src/lib/content.ts";
test("authoritative tariff page has six consistent money/speed projections", () => {
  assert.equal(tariffs.length, 6);
  assert.deepEqual(
    tariffs.map((t) => t.amountMinor),
    ["2500", "3000", "4500", "3000", "3500", "5000"],
  );
  assert.deepEqual(
    tariffs.filter((t) => t.category === "internet").map((t) => t.downloadMbps),
    [200, 300, 1000],
  );
  assert.ok(
    tariffs.every(
      (t) =>
        t.source.url === "https://cityline.az/tarifler/" &&
        (t.category === "tv"
          ? t.uploadMbps === null
          : t.uploadMbps === t.downloadMbps),
    ),
  );
});
test("comparison deduplicates, resolves source IDs and caps at three", () => {
  const selected = selectComparison([
    tariffs[0].id,
    tariffs[0].id,
    ...tariffs.slice(1).map((t) => t.id),
  ]);
  assert.equal(selected.length, 3);
  assert.equal(selected[0], tariffs[0]);
  assert.equal(selectComparison(["unknown"]).length, 0);
});
test("all migrated pages validate against the real renderer registry", () => {
  for (const entry of migrationEntries.filter((e) => e.payload.builderPage)) {
    const report = validatePage(entry.payload.builderPage, [
      ...coreManifests,
      ...citylineManifests,
    ]);
    assert.equal(
      report.canPublish,
      true,
      entry.slug + JSON.stringify(report.diagnostics),
    );
  }
});
test("IDs are unique stable UUIDs and tariff block stores references only", () => {
  assert.equal(
    new Set(migrationEntries.map((e) => e.id)).size,
    migrationEntries.length,
  );
  assert.equal(stableId("hello"), stableId("hello"));
  for (const entry of migrationEntries.filter((e) => e.payload.builderPage)) {
    const page = entry.payload.builderPage as {
      sections: {
        type: string;
        props: unknown;
        dataBindings: Record<string, { entryId: string }>;
      }[];
    };
    for (const s of page.sections.filter(
      (s) => s.type === "cityline.tariffs",
    )) {
      assert.equal(Object.keys(s.dataBindings).length, 6);
      assert.ok(!JSON.stringify(s.props).includes("amountMinor"));
      assert.ok(
        Object.values(s.dataBindings).every((r) =>
          tariffs.some((t) => t.id === r.entryId),
        ),
      );
    }
  }
});
test("every seed satisfies its registered business validator", () => {
  for (const entry of migrationEntries) {
    const definition = contentDefinitions.find(
      (d) => d.typeKey === entry.typeKey,
    );
    assert.ok(definition, entry.typeKey);
    definition.validate(entry.payload);
  }
});
test("missing translations stay unapproved and no coverage/theme leftovers migrate", () => {
  assert.ok(
    migrationEntries.every(
      (e) => !e.localeApprovals.ru && !e.localeApprovals.en,
    ),
  );
  assert.ok(
    migrationEntries.every(
      (e) =>
        !/(coverage|ehate|privacy-policy|terms-conditions|testimonials|movies|shop|faq)/.test(
          e.slug,
        ),
    ),
  );
});
test("technical work dates retain unknown end and actual statuses", () => {
  assert.equal(technicalWorks.length, 3);
  assert.equal(technicalWorks.find((w) => w.id === "2324")?.endDate, null);
  assert.equal(technicalWorks.find((w) => w.id === "2324")?.status, "extended");
});
test("fallback SEO is noindex AZ canonical and XML/JSON are escaped", () => {
  for (const locale of ["ru", "en"] as const) {
    const seo = pageSeo("tarifler", locale)!;
    assert.equal(seo.index, false);
    assert.equal(seo.canonical, "/az/tarifler");
    assert.deepEqual(Object.keys(seo.alternates), ["az"]);
  }
  assert.equal(escapeXml('a&<"'), "a&amp;&lt;&quot;");
  assert.ok(!safeJson({ value: "</script>" }).includes("</script>"));
});
test("metadata origin rejects localhost and non-HTTPS origins", () => {
  const previous = process.env.CITYLINE_SITE_ORIGIN;
  try {
    process.env.CITYLINE_SITE_ORIGIN = "http://localhost:5473";
    assert.throws(siteOrigin);
    process.env.CITYLINE_SITE_ORIGIN = "https://cityline.az";
    assert.equal(siteOrigin(), "https://cityline.az");
  } finally {
    if (previous === undefined) delete process.env.CITYLINE_SITE_ORIGIN;
    else process.env.CITYLINE_SITE_ORIGIN = previous;
  }
});
test("tariff validator rejects invalid upload, money and category", () => {
  const d = contentDefinitions.find((d) => d.typeKey === "cityline.tariff")!;
  for (const invalid of [
    { uploadMbps: -1 },
    { amountMinor: "25.5" },
    { category: "fake" },
  ])
    assert.throws(() => d.validate({ ...tariffs[0], ...invalid }));
});
test("technical work validator rejects impossible calendar dates and inverted ranges", () => {
  const d = contentDefinitions.find(
    (d) => d.typeKey === "cityline.technical-work",
  )!;
  assert.throws(() =>
    d.validate({ ...technicalWorks[0], startDate: "2026-02-30" }),
  );
  assert.throws(() =>
    d.validate({ ...technicalWorks[0], endDate: "2026-09-30" }),
  );
});
test("settings and post validators reject unsafe URLs and non-UUID categories", () => {
  const settings = migrationEntries.find(
    (e) => e.typeKey === "cityline.site-settings",
  )!;
  assert.throws(() =>
    contentDefinitions
      .find((d) => d.typeKey === "cityline.site-settings")!
      .validate({ ...settings.payload, account: "javascript:alert(1)" }),
  );
  assert.throws(() =>
    contentDefinitions
      .find((d) => d.typeKey === "cityline.post")!
      .validate({ categoryIds: ["not-an-id"] }),
  );
});
