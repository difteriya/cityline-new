// @vitest-environment jsdom
import { afterEach, describe, it, expect, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { createSection, type Page } from "@cityline/page-renderer";
import { PageBuilder } from "./Builder";
afterEach(cleanup);
const initial = (): Page => ({
  builderSchemaVersion: 1,
  pageId: "64868a88-40c0-4495-b03d-2b6053ad2c37",
  sections: [
    createSection("hero", "fcdb3247-b216-4222-985a-293da4ccc392"),
    createSection("text", "f5fb2abb-e11e-43e1-bc71-5b3c82c82542"),
  ],
});
function Harness({ changed = () => {} }: { changed?: (p: Page) => void }) {
  const [p, setPage] = useState(initial);
  return (
    <PageBuilder
      value={p}
      onChange={(p) => {
        setPage(p);
        changed(p);
      }}
    />
  );
}
describe("reusable controlled builder", () => {
  it("adds through accessible palette, edits, undo and redo retain ids", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness changed={spy} />);
    await user.click(screen.getByRole("button", { name: "Çağırış əlavə et" }));
    expect(screen.getByText("Bölmələr").textContent).toContain("3");
    const title = screen.getByLabelText("Başlıq *");
    const id = spy.mock.lastCall![0].sections.at(-1)!.id;
    await user.clear(title);
    await user.type(title, "Yeni səhifə");
    expect(spy.mock.lastCall![0].sections.at(-1)!.localizedProps.az.title).toBe(
      "Yeni səhifə",
    );
    await user.click(screen.getByRole("button", { name: /Geri al/ }));
    expect((screen.getByLabelText("Başlıq *") as HTMLInputElement).value).toBe(
      "Başlıq",
    );
    await user.click(screen.getByRole("button", { name: /Təkrar et/ }));
    expect((screen.getByLabelText("Başlıq *") as HTMLInputElement).value).toBe(
      "Yeni səhifə",
    );
    expect(spy.mock.lastCall![0].sections.at(-1)!.id).toBe(id);
  });
  it("locale editing preserves AZ, shows fallbacks, reset stores null and optional empty stays explicit", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness changed={spy} />);
    await user.selectOptions(screen.getByLabelText("Mətn dili"), "ru");
    expect(screen.getAllByText(/AZ mənbə göstərilir/).length).toBeGreaterThan(
      0,
    );
    await user.type(screen.getByLabelText("Başlıq *"), "Русский");
    expect(spy.mock.lastCall![0].sections[0].localizedProps.az.title).toBe(
      "Başlıq",
    );
    expect(spy.mock.lastCall![0].sections[0].localizedProps.ru.title).toBe(
      "Русский",
    );
    const body = screen.getByLabelText("Açıqlama");
    await user.type(body, "x");
    await user.clear(body);
    expect(spy.mock.lastCall![0].sections[0].localizedProps.ru.body).toBe("");
    await user.click(
      screen.getAllByRole("button", { name: "AZ mənbəyə qaytar" })[1],
    );
    expect(
      spy.mock.lastCall![0].sections[0].localizedProps.ru.title,
    ).toBeNull();
  });
  it("duplicates, reorders using accessible fallback, and confirms deletion with focus recovery", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
    };
    render(<Harness changed={spy} />);
    await user.click(screen.getByRole("button", { name: "Surətini yarat" }));
    expect(spy.mock.lastCall![0].sections).toHaveLength(3);
    expect(
      new Set(
        spy.mock.lastCall![0].sections.map(
          (s: Page["sections"][number]) => s.id,
        ),
      ).size,
    ).toBe(3);
    await user.click(screen.getByRole("button", { name: "2. bölməni yuxarı" }));
    expect(spy.mock.lastCall![0].sections[1].id).toBe(initial().sections[0].id);
    await user.click(screen.getByRole("button", { name: "Sil" }));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Ləğv et",
      }),
    );
    expect(spy.mock.lastCall![0].sections).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: "Sil" }));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Bölməni sil",
      }),
    );
    await waitFor(() =>
      expect(document.activeElement?.textContent).toContain("Bölmələr"),
    );
    expect(spy.mock.lastCall![0].sections).toHaveLength(2);
  });
  it("render-only preview removes editor and returns without loss", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /Önizləmə/ }));
    expect(screen.queryByLabelText("Bölmə kitabxanası")).toBeNull();
    expect(screen.queryByLabelText("Bölmə parametrləri")).toBeNull();
    await user.click(screen.getByRole("button", { name: /Redaktora qayıt/ }));
    expect(screen.getByLabelText("Bölmə kitabxanası")).toBeTruthy();
  });
  it("unknown section is retained and diagnosed instead of deleting payload", () => {
    const p = initial();
    p.sections[0].type = "future.block";
    const spy = vi.fn();
    render(<PageBuilder value={p} onChange={spy} />);
    expect(screen.getByText(/Bu komponent tanınmır/)).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
  });
  it("handles keyboard lift and cancel without adding history changes", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness changed={spy} />);
    const handle = screen.getByRole("button", { name: "1. bölməni daşı" });
    handle.focus();
    await user.keyboard(" ");
    await user.keyboard("{Escape}");
    expect(spy).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: /Geri al/ }).hasAttribute("disabled"),
    ).toBe(true);
    expect(document.activeElement).toBe(handle);
  });
  it("updates visibility through labelled checkboxes", async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness changed={spy} />);
    await user.click(screen.getByRole("checkbox", { name: "Mobil" }));
    expect(spy.mock.lastCall![0].sections[0].visibility.mobile).toBe(false);
  });
  it("rejects oversize files without changing controlled JSON", async () => {
    render(<Harness />);
    const file = new File(["x".repeat(262145)], "too-big.json", {
      type: "application/json",
    });
    fireEvent.change(screen.getByLabelText("JSON faylı"), {
      target: { files: [file] },
    });
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .some((s) => s.textContent?.includes("256 KiB")),
      ).toBe(true),
    );
  });
});

describe("CMS integration controlled boundary", () => {
  it("reflects savedValue updates immediately and emits dirty changes", async () => {
    const p = initial();
    const updated = structuredClone(p);
    updated.sections[0].localizedProps.az!.title = "Updated";
    const changed = vi.fn();
    const view = render(
      <PageBuilder
        value={updated}
        savedValue={p}
        onChange={() => {}}
        onDirtyChange={changed}
      />,
    );
    expect(screen.getByText("Yadda saxlanmamış dəyişikliklər")).toBeTruthy();
    view.rerender(
      <PageBuilder
        value={updated}
        savedValue={updated}
        onChange={() => {}}
        onDirtyChange={changed}
      />,
    );
    await waitFor(() => expect(changed).toHaveBeenLastCalledWith(false));
    expect(screen.getByText("Yerli qaralama")).toBeTruthy();
  });
});
