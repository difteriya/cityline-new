import { describe, it, expect } from "vitest";
import { createSection, type Page } from "@cityline/page-renderer";
import { historyOf, changeHistory, undo, redo } from "./history";
const page: Page = {
  builderSchemaVersion: 1,
  pageId: "7f6728a4-6462-4192-8f4d-a9c6b5f8461c",
  sections: [createSection("text")],
};
describe("bounded immutable history", () => {
  it("coalesces typing in a field, keeps ids and preserves undo/redo snapshots", () => {
    const h = historyOf(page);
    const p = structuredClone(page);
    p.sections[0].localizedProps.az!.title = "One";
    const a = changeHistory(h, p, "title");
    p.sections[0].localizedProps.az!.title = "Two";
    const b = changeHistory(a, p, "title");
    expect(b.past).toHaveLength(1);
    expect(a.present.sections[0].localizedProps.az!.title).toBe("One");
    expect(undo(b).present).toEqual(page);
    expect(redo(undo(b)).present).toEqual(b.present);
    expect(b.present.sections[0].id).toBe(page.sections[0].id);
  });
  it("ignores canceled/no-op drag and clears redo on new edit", () => {
    const h = historyOf(page);
    expect(changeHistory(h, page)).toBe(h);
    const p = { ...page, pageId: crypto.randomUUID() };
    const u = undo(changeHistory(h, p));
    expect(
      changeHistory(u, { ...page, pageId: crypto.randomUUID() }).future,
    ).toHaveLength(0);
  });
  it("caps past history at sixty snapshots", () => {
    let h = historyOf(page);
    for (let i = 0; i < 80; i++)
      h = changeHistory(h, { ...page, pageId: crypto.randomUUID() });
    expect(h.past).toHaveLength(60);
  });
});
