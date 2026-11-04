import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import {
  createSection,
  addSection,
  duplicateSection,
  reorderSection,
  importPage,
  exportPage,
  validatePage,
  resolveField,
  localeReport,
  safeHref,
  MAX_JSON_BYTES,
  type Page,
} from "../src/model.js";
import { PageRenderer, renderReport } from "../src/Renderer.js";
const id = "df7470cd-77bc-4492-805d-daa1d81c24ad";
const page = (): Page => ({
  builderSchemaVersion: 1,
  pageId: id,
  sections: [createSection("hero", id)],
});
describe("versioned builder contract", () => {
  it("adds without mutating and preserves ids on reorder", () => {
    const p = page();
    const second = createSection("text");
    const added = addSection(p, second);
    const moved = reorderSection(added, 0, 1);
    expect(p.sections).toHaveLength(1);
    expect(moved.sections.map((s) => s.id)).toEqual([second.id, id]);
    expect(reorderSection(p, 0, 5)).toBe(p);
  });
  it("duplicates with a new id and deep independent props", () => {
    const p = page();
    const copy = duplicateSection(p, id);
    expect(copy.sections[1].id).not.toBe(id);
    copy.sections[1].localizedProps.az!.title = "Changed";
    expect(p.sections[0].localizedProps.az!.title).toBe("Başlıq");
  });
  it("round trips JSON and enforces UUID unique identifiers", () => {
    const p = page();
    expect(importPage(exportPage(p)).page).toEqual(p);
    expect(
      validatePage({ ...p, sections: [...p.sections, ...p.sections] })
        .canPublish,
    ).toBe(false);
  });
  it("fallback never writes translation and preserves intentional optional empty", () => {
    const p = page();
    const s = p.sections[0];
    s.localizedProps.ru = { body: "", title: null };
    const before = exportPage(p);
    expect(resolveField(s, "title", "ru")).toEqual({
      value: "Başlıq",
      fallback: true,
    });
    expect(resolveField(s, "body", "ru")).toEqual({
      value: "",
      fallback: false,
    });
    expect(exportPage(p)).toBe(before);
  });
  it("requires actual localized required content and admin approval for index hints", () => {
    const p = page();
    expect(localeReport(p, "az").canIndex).toBe(false);
    expect(localeReport(p, "az", true).canIndex).toBe(true);
    expect(localeReport(p, "ru", true).canIndex).toBe(false);
    p.sections[0].localizedProps.ru = { title: "Заголовок" };
    expect(localeReport(p, "ru", true).canIndex).toBe(true);
  });
  it("rejects required explicit empty but optional empty is valid", () => {
    const p = page();
    p.sections[0].localizedProps.az!.body = "";
    expect(validatePage(p).canPublish).toBe(true);
    p.sections[0].localizedProps.az!.title = "";
    expect(validatePage(p).diagnostics.some((d) => d.code === "REQUIRED")).toBe(
      true,
    );
  });
  it("preserves unknown components and versions losslessly while blocking publication", () => {
    const p = page();
    p.sections[0].type = "plugin.future";
    p.sections[0].props = { opaque: ["keep", 7] };
    const result = importPage(exportPage(p));
    expect(result.page).toEqual(p);
    expect(result.canPublish).toBe(false);
    p.sections[0].type = "hero";
    p.sections[0].componentVersion = 9;
    expect(importPage(exportPage(p)).page).toEqual(p);
  });
  it.each([
    "javascript:alert(1)",
    "data:text/html,test",
    "//evil.test",
    "https://user:pass@example.com",
    "/\\evil.test",
    "https://example.com\n",
    "http://example.com",
  ])("rejects unsafe URL %s", (url) => {
    expect(safeHref(url)).toBe(false);
    const p = page();
    p.sections[0].props.href = url;
    expect(validatePage(p).canPublish).toBe(false);
  });
  it.each([
    "/contact",
    "#faq",
    "https://example.com/path",
    "mailto:hello@example.com",
    "tel:+994123456789",
  ])("allows safe URL %s", (url) => expect(safeHref(url)).toBe(true));
  it("rejects HTML/script with precise paths and prototype injection", () => {
    const p = page();
    p.sections[0].localizedProps.az!.title = "<img src=x onerror=alert(1)>";
    expect(
      validatePage(p).diagnostics.some(
        (d) => d.path.endsWith(".title") && d.code === "UNSAFE_TEXT",
      ),
    ).toBe(true);
    expect(
      importPage('{"__proto__":{"polluted":true}}').diagnostics.some(
        (d) => d.code === "PROTOTYPE",
      ),
    ).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it("rejects oversized, malformed, unexpected and nested invalid data", () => {
    expect(importPage(" ".repeat(MAX_JSON_BYTES + 1)).diagnostics[0].code).toBe(
      "SIZE",
    );
    expect(importPage("{").diagnostics[0].code).toBe("JSON");
    expect(
      validatePage({ ...page(), fetch: "https://example.com" }).canPublish,
    ).toBe(false);
    const p = page();
    p.sections[0].dataBindings = {
      tariff: { kind: "local-entry", typeKey: "tariff", entryId: id },
    };
    expect(validatePage(p).canPublish).toBe(true);
    expect(renderReport(p).unresolved).toHaveLength(1);
    expect(renderReport(p).canPublish).toBe(false);
  });
  it("limits section count and rejects arbitrary binding fetch payload", () => {
    const p = page();
    p.sections = Array.from({ length: 61 }, () => createSection("text"));
    expect(validatePage(p).canPublish).toBe(false);
    const q = page();
    (q.sections[0].dataBindings as unknown as Record<string, unknown>).bad = {
      kind: "fetch",
      url: "https://example.com",
    };
    expect(validatePage(q).canPublish).toBe(false);
  });
});
describe("public SSR renderer independent from editor", () => {
  it("renders identical stable HTML from identical JSON and one h1 across duplicate hero sections", () => {
    const p = duplicateSection(page(), id);
    const html = renderToStaticMarkup(createElement(PageRenderer, { page: p }));
    expect(html).toBe(
      renderToStaticMarkup(
        createElement(PageRenderer, { page: importPage(exportPage(p)).page! }),
      ),
    );
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html).not.toContain("dnd");
    expect(html).not.toContain("contenteditable");
  });
  it("supports external h1 policy and semantic FAQ", () => {
    const p = addSection(page(), createSection("faq"));
    const html = renderToStaticMarkup(
      createElement(PageRenderer, { page: p, headingPolicy: "external-h1" }),
    );
    expect(html).not.toContain("<h1>");
    expect(html).toContain("<details>");
    expect(html).toContain("<summary>");
  });
  it("never renders raw HTML and includes visibility tokens", () => {
    const p = page();
    p.sections[0].localizedProps.az!.title = "Fish & chips";
    p.sections[0].visibility = { desktop: false, mobile: true };
    const html = renderToStaticMarkup(createElement(PageRenderer, { page: p }));
    expect(html).toContain("Fish &amp; chips");
    expect(html).toContain("pr-hide-desktop");
    p.sections[0].localizedProps.az!.title = "<script>alert(1)</script>";
    expect(
      renderToStaticMarkup(createElement(PageRenderer, { page: p })),
    ).not.toContain("<script>");
  });
  it("diagnoses unknown versions and resolves local data only via explicit pure resolver", () => {
    const p = page();
    p.sections[0].componentVersion = 2;
    expect(
      renderToStaticMarkup(createElement(PageRenderer, { page: p })),
    ).toContain("v2");
    p.sections[0].componentVersion = 1;
    p.sections[0].dataBindings = {
      offer: { kind: "local-entry", typeKey: "offer", entryId: id },
    };
    expect(
      renderToStaticMarkup(createElement(PageRenderer, { page: p })),
    ).toContain("Yerli məlumat gözlənilir");
    const report = renderReport(p, "az", false, () => ({
      content: "Local published entry",
      version: "rev-4",
    }));
    expect(report.dependencies).toEqual([{ entryId: id, version: "rev-4" }]);
  });
});
