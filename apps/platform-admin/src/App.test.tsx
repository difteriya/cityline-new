import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { App } from "./App";
const project = {
  id: "p1",
  name: "Cityline",
  publicUrl: "https://cityline.example.test",
  cmsUrl: "https://cms.cityline.example.test",
  connectionSummary: { status: "not_configured", launchAvailable: false },
};
function setup(role = "customer", path = "/projects", empty = false) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const p = String(input).split("?")[0];
      const payload = p.endsWith("/me")
        ? { id: "u1", role }
        : p.endsWith("/p1")
          ? project
          : p.endsWith("/missing")
            ? { error: { code: "NOT_FOUND" } }
            : {
                items: empty ? [] : [project],
                page: { hasMore: false, nextCursor: null },
              };
      return new Response(JSON.stringify(payload), {
        status: p.endsWith("/missing") ? 404 : 200,
      });
    }),
  );
  const router = createMemoryRouter([{ path: "*", element: <App /> }], {
    initialEntries: [path],
  });
  render(<RouterProvider router={router} />);
  return router;
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("Role, route and project interface", () => {
  it("customer sees projects but no commercial or owner navigation", async () => {
    setup();
    expect(await screen.findByRole("link", { name: /Cityline/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Müştərilər/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Yeni layihə/ })).toBeNull();
    expect(screen.queryByText("Müqavilələr")).toBeNull();
  });
  it("project selection updates the URL and shows ordinary CMS link, not fake SSO", async () => {
    const router = setup();
    await screen.findByRole("link", { name: /Cityline/ });
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Layihə seç" }),
      "p1",
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/projects/p1"),
    );
    const a = await screen.findByRole("link", { name: /CMS giriş səhifəsi/ });
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    expect(
      screen
        .getByRole("button", { name: "Avtomatik giriş" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });
  it("handles empty customer catalog", async () => {
    setup("customer", "/projects", true);
    expect(await screen.findByText("Hələ layihə yoxdur")).toBeTruthy();
  });
  it("unknown project does not reuse previous data", async () => {
    setup("customer", "/projects/missing");
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(
      screen.queryByRole("link", { name: /CMS giriş səhifəsi/ }),
    ).toBeNull();
    expect(screen.queryByRole("heading", { name: "Cityline" })).toBeNull();
  });
  it("superadmin sees management navigation and create action", async () => {
    setup("superadmin");
    expect(
      await screen.findByRole("link", { name: /Yeni layihə/ }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: /Müştərilər/ })).toBeTruthy();
  });
});

describe("Customer editing and navigation", () => {
  function editSetup(conflict = false) {
    const record = {
      id: "c1",
      displayName: "Fəridə",
      contacts: { phone: "123" },
      cooperationStatus: "active",
      active: true,
      createdAt: "2026-10-17T12:00:00Z",
      version: 1,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string, init?: RequestInit) => {
        const p = String(input).split("?")[0];
        if (p === "/api/v1/me")
          return new Response(
            JSON.stringify({ id: "owner", role: "superadmin" }),
          );
        if (p === "/api/v1/customers/c1") {
          if (init?.method === "PATCH" && conflict)
            return new Response(
              JSON.stringify({ error: { code: "VERSION_MISMATCH" } }),
              { status: 412 },
            );
          return new Response(
            JSON.stringify(
              init?.method === "PATCH"
                ? { ...record, ...JSON.parse(String(init.body)), version: 2 }
                : record,
            ),
            { headers: { ETag: init?.method === "PATCH" ? '"2"' : '"1"' } },
          );
        }
        return new Response(
          JSON.stringify({
            items: [],
            page: { hasMore: false, nextCursor: null },
          }),
        );
      }),
    );
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
    };
    const router = createMemoryRouter([{ path: "*", element: <App /> }], {
      initialEntries: ["/customers/c1"],
    });
    render(<RouterProvider router={router} />);
    return router;
  }
  it("save stays on the detail without triggering discard confirmation", async () => {
    const router = editSetup();
    const phone = await screen.findByLabelText("Telefon");
    await userEvent.clear(phone);
    await userEvent.type(phone, "456");
    const name = screen.getByLabelText("Ad / şirkət adı");
    await userEvent.clear(name);
    await userEvent.type(name, "Yeni ad");
    await userEvent.click(screen.getByRole("button", { name: "Saxla" }));
    expect(await screen.findByText("Dəyişikliklər saxlanıldı.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(router.state.location.pathname).toBe("/customers/c1");
    expect((phone as HTMLInputElement).value).toBe("456");
    expect(
      await screen.findByRole("heading", { name: "Yeni ad" }),
    ).toBeTruthy();
  });
  it("retains input after stale ETag and blocks unsaved navigation", async () => {
    editSetup(true);
    const phone = await screen.findByLabelText("Telefon");
    await userEvent.clear(phone);
    await userEvent.type(phone, "789");
    await userEvent.click(screen.getByRole("button", { name: "Saxla" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect((phone as HTMLInputElement).value).toBe("789");
    await userEvent.click(
      screen.getByRole("link", { name: /Müştərilərə qayıt/ }),
    );
    expect(await screen.findByRole("dialog")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Ləğv et" }));
    expect((phone as HTMLInputElement).value).toBe("789");
  });
});
describe("Creation redirects after a successful save", () => {
  for (const kind of ["customers", "projects"])
    it(`${kind} creation releases only its own unsaved guard before navigating`, async () => {
      const customer = {
        id: "c-new",
        displayName: "Müştəri",
        contacts: {},
        active: true,
        cooperationStatus: "active",
        createdAt: "2026-10-17T12:00:00Z",
        version: 1,
      };
      const created = {
        id: "p-new",
        customerId: "c-new",
        name: "Yeni layihə",
        publicUrl: "https://new.example.test",
        cmsUrl: "https://cms.new.example.test",
        projectStatus: "planned",
        version: 1,
      };
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: string, init?: RequestInit) => {
          const p = String(input).split("?")[0];
          let data: unknown;
          if (p.endsWith("/me")) data = { id: "owner", role: "superadmin" };
          else if (init?.method === "POST")
            data =
              kind === "customers"
                ? { ...customer, ...JSON.parse(String(init.body)) }
                : { ...created, ...JSON.parse(String(init.body)) };
          else if (p.endsWith("/c-new")) data = customer;
          else if (p.endsWith("/p-new")) data = created;
          else
            data = {
              items: p.endsWith("/customers") ? [customer] : [],
              page: { hasMore: false, nextCursor: null },
            };
          return new Response(JSON.stringify(data), {
            headers: { ETag: '"1"' },
          });
        }),
      );
      const router = createMemoryRouter([{ path: "*", element: <App /> }], {
        initialEntries: [`/${kind}/new`],
      });
      render(<RouterProvider router={router} />);
      if (kind === "customers")
        await userEvent.type(
          await screen.findByLabelText("Ad / şirkət adı"),
          "Yeni müştəri",
        );
      else {
        await userEvent.type(
          await screen.findByLabelText("Layihə adı"),
          "Yeni layihə",
        );
        await waitFor(() =>
          expect(
            (screen.getByLabelText("Müştəri") as HTMLSelectElement).disabled,
          ).toBe(false),
        );
        await userEvent.selectOptions(
          screen.getByLabelText("Müştəri"),
          "c-new",
        );
        await userEvent.type(
          screen.getByLabelText("Vebsayt ünvanı"),
          "https://new.example.test",
        );
        await userEvent.type(
          screen.getByLabelText(/CMS ünvanı/),
          "https://cms.new.example.test",
        );
      }
      await userEvent.click(screen.getByRole("button", { name: "Saxla" }));
      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          `/${kind}/${kind === "customers" ? "c-new" : "p-new"}`,
        ),
      );
      expect(screen.queryByRole("dialog")).toBeNull();
    });
});
