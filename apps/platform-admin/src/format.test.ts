import { expect, it } from "vitest";
import { formatDate } from "./format";
it("formats a stable numeric date in Baku, including UTC day boundary", () => {
  expect(formatDate("2026-10-17T21:30:00Z")).toBe("18.10.2026");
  expect(formatDate()).toBe("—");
});
