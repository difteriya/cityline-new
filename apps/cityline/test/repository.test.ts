import test from "node:test";
import assert from "node:assert/strict";
import {
  getContentSnapshot,
  readSnapshot,
  pageEntry,
  siteSettings,
  type ContentSnapshot,
  type PublicEntry,
} from "../src/lib/repository.ts";
import { entryReady, entrySeo } from "../src/lib/seo.ts";
import { migrationEntries } from "../../../modules/cityline/cms-seed.ts";
import { tariffs, technicalWorks } from "../../../modules/cityline/content.ts";
const snapshot: ContentSnapshot = {
  mode: "migration-fixture",
  entries: migrationEntries,
  tariffs: [...tariffs],
  technicalWorks: [...technicalWorks],
};
test("CMS outage fails closed and never returns migration fixtures", async () => {
  const previous = process.env.CITYLINE_CMS_ORIGIN;
  const fetchOriginal = globalThis.fetch;
  try {
    process.env.CITYLINE_CMS_ORIGIN = "http://127.0.0.1:4201";
    globalThis.fetch = async () => new Response("", { status: 503 });
    await assert.rejects(readSnapshot, /Published content unavailable/);
  } finally {
    globalThis.fetch = fetchOriginal;
    if (previous === undefined) delete process.env.CITYLINE_CMS_ORIGIN;
    else process.env.CITYLINE_CMS_ORIGIN = previous;
  }
});
test("empty CMS publication stays empty and missing settings fails readiness", async () => {
  const previous = process.env.CITYLINE_CMS_ORIGIN;
  const fetchOriginal = globalThis.fetch;
  try {
    process.env.CITYLINE_CMS_ORIGIN = "http://127.0.0.1:4201";
    globalThis.fetch = async () =>
      Response.json({ items: [], nextOffset: null });
    const result = await readSnapshot();
    assert.equal(result.mode, "published-repository");
    assert.equal(result.entries.length, 0);
    assert.equal(result.tariffs.length, 0);
    assert.equal(pageEntry(result, ""), undefined);
    assert.throws(() => siteSettings(result));
  } finally {
    globalThis.fetch = fetchOriginal;
    if (previous === undefined) delete process.env.CITYLINE_CMS_ORIGIN;
    else process.env.CITYLINE_CMS_ORIGIN = previous;
  }
});
test("publication revision IDs flow into tariff dependency cache keys", async () => {
  const previous = process.env.CITYLINE_CMS_ORIGIN;
  const fetchOriginal = globalThis.fetch;
  try {
    process.env.CITYLINE_CMS_ORIGIN = "http://127.0.0.1:4201";
    const entry = migrationEntries.find(
      (e) => e.typeKey === "cityline.tariff",
    )!;
    globalThis.fetch = async () =>
      Response.json({
        items: [{ ...entry, revisionId: "actual-published-revision" }],
        nextOffset: null,
      });
    const result = await readSnapshot();
    assert.equal(result.tariffs[0].revision, "actual-published-revision");
  } finally {
    globalThis.fetch = fetchOriginal;
    if (previous === undefined) delete process.env.CITYLINE_CMS_ORIGIN;
    else process.env.CITYLINE_CMS_ORIGIN = previous;
  }
});
test("SEO omits unapproved translations and withdrawn tariff dependencies", () => {
  const home = pageEntry(snapshot, "")!;
  assert.equal(entryReady(home, "ru", snapshot), false);
  assert.equal(entryReady(home, "az", snapshot), true);
  assert.equal(entryReady(home, "az", { ...snapshot, tariffs: [] }), false);
  assert.equal(entrySeo(home, "ru", snapshot).canonical, "/az");
});
test("ready core translations get reciprocal canonical alternates", () => {
  const entry = structuredClone(
    pageEntry(snapshot, "about-us")!,
  ) as PublicEntry;
  entry.title.ru = "О компании";
  entry.localeApprovals.ru = true;
  const page = entry.payload.builderPage as {
    sections: { localizedProps: Record<string, Record<string, string>> }[];
  };
  for (const section of page.sections)
    section.localizedProps.ru = Object.fromEntries(
      Object.keys(section.localizedProps.az).map((key) => [
        key,
        "Тест перевода",
      ]),
    );
  const az = entrySeo(entry, "az", snapshot),
    ru = entrySeo(entry, "ru", snapshot);
  assert.equal(ru.ready, true);
  assert.equal(ru.canonical, "/ru/about-us");
  assert.deepEqual(az.alternates, ru.alternates);
});
test("requests close together share one CMS read and a failure is retried", async () => {
  const previous = process.env.CITYLINE_CMS_ORIGIN;
  const fetchOriginal = globalThis.fetch;
  let calls = 0;
  try {
    process.env.CITYLINE_CMS_ORIGIN = "http://127.0.0.1:4201";
    globalThis.fetch = async () =>
      ++calls === 1
        ? new Response("", { status: 503 })
        : Response.json({ items: [], nextOffset: null });
    await assert.rejects(getContentSnapshot);
    await Promise.all([getContentSnapshot(), getContentSnapshot()]);
    await getContentSnapshot();
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = fetchOriginal;
    if (previous === undefined) delete process.env.CITYLINE_CMS_ORIGIN;
    else process.env.CITYLINE_CMS_ORIGIN = previous;
  }
});
