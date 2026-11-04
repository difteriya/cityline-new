import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createSection,
  validatePage,
  PageRenderer,
  coreManifests,
} from "../src/index";
it("renders all 20 standard widgets as SSR without editor code or script execution", () => {
  const widgets = coreManifests.filter(
    (m) => !["hero", "text", "features", "faq", "cta"].includes(m.type),
  );
  expect(widgets).toHaveLength(20);
  for (const manifest of widgets) {
    const page = {
      builderSchemaVersion: 1 as const,
      pageId: crypto.randomUUID(),
      sections: [createSection(manifest.type)],
    };
    expect(validatePage(page).canPublish, manifest.type).toBe(true);
    expect(() =>
      renderToStaticMarkup(<PageRenderer page={page} />),
    ).not.toThrow();
  }
});
it("keeps numeric styles bounded and never renders unsafe media as active content", () => {
  const section = createSection("spacer");
  section.props.height = "999999";
  const page = {
    builderSchemaVersion: 1 as const,
    pageId: crypto.randomUUID(),
    sections: [section],
  };
  expect(renderToStaticMarkup(<PageRenderer page={page} />)).toContain(
    "height:600px",
  );
  const image = createSection("image");
  image.props.src = "javascript:alert(1)";
  expect(validatePage({ ...page, sections: [image] }).canPublish).toBe(false);
});
