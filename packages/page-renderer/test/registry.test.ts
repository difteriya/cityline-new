import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import {
  coreManifests,
  validateRegistry,
  createSection,
  validatePage,
  type Manifest,
  type Page,
} from "../src/model.js";
import {
  PageRenderer,
  renderReport,
  type RendererExtension,
} from "../src/Renderer.js";
const pageId = "56f48860-5f1b-48da-993e-a01dc5bcab62";
const manifest: Manifest = {
  type: "local.notice",
  label: "Notice",
  description: "Local notice",
  supportedVersions: [2],
  rendererRef: "local/notice",
  migrations: ["local/notice-v1-v2"],
  controls: [
    {
      key: "title",
      label: "Title",
      kind: "text",
      required: true,
      localized: true,
    },
  ],
};
describe("trusted registry and defensive SSR boundary", () => {
  it("validates all built-in schemas and refuses duplicate builtin overrides", () => {
    expect(validateRegistry(coreManifests)).toEqual([]);
    expect(validateRegistry([...coreManifests, coreManifests[0]])).not.toEqual(
      [],
    );
    const p: Page = {
      builderSchemaVersion: 1,
      pageId,
      sections: [createSection("hero")],
    };
    expect(
      validatePage(p, [...coreManifests, coreManifests[0]]).canPublish,
    ).toBe(false);
  });
  it("creates and renders a trusted custom component using its version and controls", () => {
    const registry = [...coreManifests, manifest];
    const section = createSection(
      "local.notice",
      crypto.randomUUID(),
      registry,
    );
    expect(section.componentVersion).toBe(2);
    expect(section.localizedProps.az?.title).toBe("Title");
    const page: Page = { builderSchemaVersion: 1, pageId, sections: [section] };
    const extension: RendererExtension = {
      manifest,
      render: ({ section }) =>
        createElement("aside", null, section.localizedProps.az?.title),
    };
    expect(validatePage(page, registry).canPublish).toBe(true);
    expect(
      renderToStaticMarkup(
        createElement(PageRenderer, { page, extensions: [extension] }),
      ),
    ).toContain("<aside>Title</aside>");
  });
  it("reports invalid objects before traversing sections or bindings", () => {
    for (const candidate of [
      null,
      {},
      { sections: [null] },
      {
        builderSchemaVersion: 1,
        pageId,
        sections: [{ id: pageId, type: "hero", componentVersion: 1 }],
      },
    ]) {
      expect(() => renderReport(candidate as Page)).not.toThrow();
      expect(renderReport(candidate as Page).canPublish).toBe(false);
      expect(() =>
        renderToStaticMarkup(
          createElement(PageRenderer, { page: candidate as Page }),
        ),
      ).not.toThrow();
    }
  });
  it("reports all built-in controls with usable version/migration references", () => {
    for (const m of coreManifests) {
      if(m.type==='divider')expect(m.controls).toHaveLength(0);
      else expect(m.controls.length).toBeGreaterThan(0);
      expect(m.supportedVersions).toEqual([1]);
      expect(m.rendererRef).toMatch(/^core\//);
      expect(m.migrations).toEqual([]);
      const page: Page = {
        builderSchemaVersion: 1,
        pageId,
        sections: [createSection(m.type)],
      };
      expect(validatePage(page).canPublish).toBe(true);
    }
  });
});
