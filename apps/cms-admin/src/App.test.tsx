import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { App } from "./App";
const installation = {
  id: "local-installation",
  siteName: "Nümunə sayt",
  version: 1,
  coreVersion: "0.1.0",
  defaultLocale: "az",
  adminLocale: "az",
  enabledLocales: ["az", "ru", "en"],
  createdAt: "2026-10-17T10:00:00Z",
  centralCatalogRef: null,
};
const admin = {
  id: "owner-id",
  name: "Operator",
  email: "owner@example.test",
  role: "admin",
  active: true,
  version: 1,
  createdAt: "2026-10-17T10:00:00Z",
};
const response = (data: unknown, status = 200, etag = '"1"') =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ETag: etag },
  });
let authenticated: boolean;
let handler: (
  path: string,
  init: RequestInit,
) => Response | Promise<Response> | undefined;
function setup(path = "/") {
  const router = createMemoryRouter([{ path: "*", element: <App /> }], {
    initialEntries: [path],
  });
  render(<RouterProvider router={router} />);
  return router;
}
beforeEach(() => {
  authenticated = true;
  handler = () => undefined;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init = {}) => {
    const path = String(input).replace("/api/v1", "");
    const custom = await handler(path, init);
    if (custom) return custom;
    if (path === "/auth/sign-in/email") {
      authenticated = true;
      return response({ user: admin });
    }
    if (path === "/auth/sign-out") {
      authenticated = false;
      return response({ success: true });
    }
    if (path === "/me")
      return authenticated
        ? response({ user: { id: admin.id, role: "admin" } })
        : response({ error: { code: "UNAUTHENTICATED" } }, 401);
    if (path === "/installation" || path === "/settings")
      return response(installation);
    if (path.startsWith("/admins?"))
      return response({
        items: [admin],
        page: { hasMore: false, nextCursor: null },
      });
    if (path === "/admins/owner-id") return response(admin);
    return response({ error: { code: "NOT_FOUND" } }, 404);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("local CMS interface", () => {
  it("admin save updates the heading and clears only the saved draft guard", async () => {
    handler = (p, i) =>
      p === "/admins/owner-id" && i.method === "PATCH"
        ? response(
            { ...admin, name: "Yenilənmiş operator", version: 2 },
            200,
            '"2"',
          )
        : undefined;
    setup("/admins/owner-id");
    const user = userEvent.setup();
    const input = await screen.findByLabelText("Ad");
    await user.clear(input);
    await user.type(input, "Yenilənmiş operator");
    await user.click(
      screen.getByRole("button", { name: "Dəyişiklikləri saxla" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Yenilənmiş operator" }),
    ).toBeTruthy();
    await user.click(screen.getByRole("link", { name: "Siyahıya qayıt" }));
    expect(
      await screen.findByRole("heading", { name: "Administratorlar" }),
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("admin412 keeps the draft and latest server state separate", async () => {
    let changed = false;
    handler = (p, i) => {
      if (p === "/admins/owner-id" && i.method === "PATCH") {
        changed = true;
        return response({ error: { code: "VERSION_CONFLICT" } }, 412);
      }
      if (p === "/admins/owner-id" && changed)
        return response(
          { ...admin, name: "Server adı", version: 2 },
          200,
          '"2"',
        );
    };
    setup("/admins/owner-id");
    const user = userEvent.setup();
    const input = await screen.findByLabelText("Ad");
    await user.clear(input);
    await user.type(input, "Yerli qaralama");
    await user.click(
      screen.getByRole("button", { name: "Dəyişiklikləri saxla" }),
    );
    await screen.findByRole("heading", { name: "Serverdəki son versiya" });
    expect((input as HTMLInputElement).value).toBe("Yerli qaralama");
    expect(screen.getByText("Server adı")).toBeTruthy();
  });
  it("self deactivation clears private state after server acceptance", async () => {
    handler = (p, i) =>
      p === "/admins/owner-id" && i.method === "PATCH"
        ? response({ ...admin, active: false, version: 2 }, 200, '"2"')
        : undefined;
    setup("/admins/owner-id");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Deaktiv et" }));
    await user.click(screen.getByRole("button", { name: "Təsdiqlə" }));
    expect(
      await screen.findByRole("heading", { name: "CMS-ə daxil olun" }),
    ).toBeTruthy();
    expect(screen.queryByDisplayValue(admin.email)).toBeNull();
  });
  it("settings validation failure keeps edits and provides fields for correction", async () => {
    handler = (p, i) =>
      p === "/settings" && i.method === "PATCH"
        ? response(
            {
              error: {
                code: "VALIDATION_ERROR",
                fieldErrors: [
                  { path: "siteName", code: "invalid", message: "invalid" },
                ],
              },
            },
            422,
          )
        : undefined;
    setup("/settings");
    const user = userEvent.setup();
    const input = await screen.findByLabelText("Quraşdırmanın adı");
    await user.clear(input);
    await user.type(input, "   ");
    await user.click(
      screen.getByRole("button", { name: "Tənzimləmələri saxla" }),
    );
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect((input as HTMLInputElement).value).toBe("   ");
    expect(
      screen.getByText("Quraşdırmanın adı: dəyəri yoxlayın."),
    ).toBeTruthy();
  });
  it("restores the local session and shows actual installation metadata", async () => {
    setup();
    expect(
      await screen.findByRole("heading", { name: "Nümunə sayt" }),
    ).toBeTruthy();
    expect(screen.getByText("local-installation")).toBeTruthy();
    expect(screen.queryByText(/gəlir|satış/i)).toBeNull();
  });
  it("initial unauthenticated visit has no false expiry; logs in with password cleanup", async () => {
    authenticated = false;
    setup();
    const password = await screen.findByLabelText("Şifrə");
    expect(screen.queryByText(/Sessiya bitib/)).toBeNull();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("E-poçt"), "owner@example.test");
    await user.type(password, "Temporary-password");
    await user.click(screen.getByRole("button", { name: "Daxil ol →" }));
    expect(
      await screen.findByRole("heading", { name: "Nümunə sayt" }),
    ).toBeTruthy();
    expect(screen.queryByLabelText("Şifrə")).toBeNull();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
  it("invalid login clears the password and retains email for retry", async () => {
    authenticated = false;
    handler = (p) =>
      p.includes("sign-in")
        ? response({ error: { code: "INVALID_CREDENTIALS" } }, 401)
        : undefined;
    setup();
    await screen.findByLabelText("Şifrə");
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("E-poçt"), "owner@example.test");
    await user.type(screen.getByLabelText("Şifrə"), "Temporary-password");
    await user.click(screen.getByRole("button", { name: "Daxil ol →" }));
    await screen.findByRole("alert");
    expect((screen.getByLabelText("Şifrə") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("E-poçt") as HTMLInputElement).value).toBe(
      "owner@example.test",
    );
  });
  it("session expiry unmounts private form and requires login", async () => {
    setup("/settings");
    await screen.findByLabelText("Quraşdırmanın adı");
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText("Quraşdırmanın adı"));
    await user.type(
      screen.getByLabelText("Quraşdırmanın adı"),
      "Private draft",
    );
    window.dispatchEvent(new Event("cms-session-expired"));
    expect(
      await screen.findByRole("heading", { name: "CMS-ə daxil olun" }),
    ).toBeTruthy();
    expect(screen.queryByDisplayValue("Private draft")).toBeNull();
  });
  it("logout confirms and closes actual server session", async () => {
    setup();
    await screen.findByRole("heading", { name: "Nümunə sayt" });
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Hesabdan çıx ↗" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Təsdiqlə" }));
    expect(
      await screen.findByRole("heading", { name: "CMS-ə daxil olun" }),
    ).toBeTruthy();
    expect(authenticated).toBe(false);
  });
  it("create failure clears password and duplicate error keeps editable identity", async () => {
    handler = (p, i) =>
      p === "/admins" && i.method === "POST"
        ? response({ error: { code: "EMAIL_EXISTS" } }, 409)
        : undefined;
    setup("/admins/new");
    await screen.findByLabelText("İlkin şifrə");
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Ad"), "Yeni admin");
    await user.type(screen.getByLabelText("E-poçt"), "owner@example.test");
    await user.type(screen.getByLabelText("İlkin şifrə"), "Temporary-password");
    await user.click(screen.getByRole("button", { name: "Hesabı yarat" }));
    await screen.findByRole("alert");
    expect(
      (screen.getByLabelText("İlkin şifrə") as HTMLInputElement).value,
    ).toBe("");
    expect((screen.getByLabelText("Ad") as HTMLInputElement).value).toBe(
      "Yeni admin",
    );
  });
  it("successful create navigates without unsaved dialog and never returns password", async () => {
    handler = (p, i) =>
      p === "/admins" && i.method === "POST" ? response(admin, 201) : undefined;
    const router = setup("/admins/new");
    await screen.findByLabelText("İlkin şifrə");
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Ad"), "Yeni admin");
    await user.type(screen.getByLabelText("E-poçt"), "new@example.test");
    await user.type(screen.getByLabelText("İlkin şifrə"), "Temporary-password");
    await user.click(screen.getByRole("button", { name: "Hesabı yarat" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/admins/owner-id"),
    );
    expect(
      await screen.findByText(
        "Administrator yaradıldı. İlkin şifrə yadda saxlanılmadı.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("last active server conflict leaves account active and explains recovery", async () => {
    handler = (p, i) =>
      p === "/admins/owner-id" && i.method === "PATCH"
        ? response({ error: { code: "LAST_ACTIVE_ADMIN" } }, 409)
        : undefined;
    setup("/admins/owner-id");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Deaktiv et" }));
    await user.click(screen.getByRole("button", { name: "Təsdiqlə" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(
      screen.getByText(/Son aktiv administratoru deaktiv etmək olmaz/),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Deaktiv et" })).toBeTruthy();
  });
  it("settings412 preserves draft until explicit latest replacement; protects navigation", async () => {
    let conflict = false;
    handler = (p, i) => {
      if (p === "/settings" && i.method === "PATCH") {
        conflict = true;
        return response({ error: { code: "VERSION_CONFLICT" } }, 412);
      }
      if (p === "/settings" && conflict)
        return response(
          { ...installation, siteName: "Başqa sessiyanın adı", version: 2 },
          200,
          '"2"',
        );
    };
    const router = setup("/settings");
    const user = userEvent.setup();
    const input = await screen.findByLabelText("Quraşdırmanın adı");
    await user.clear(input);
    await user.type(input, "Mənim qaralamam");
    await user.click(
      screen.getByRole("button", { name: "Tənzimləmələri saxla" }),
    );
    await screen.findByText("Yeni versiya mövcuddur");
    expect((input as HTMLInputElement).value).toBe("Mənim qaralamam");
    await user.click(screen.getByRole("link", { name: "Administratorlar" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(router.state.location.pathname).toBe("/settings");
    await user.click(screen.getByRole("button", { name: "Geri qayıt" }));
    await user.click(
      screen.getByRole("button", { name: "Son versiyanı formaya götür" }),
    );
    expect((input as HTMLInputElement).value).toBe("Başqa sessiyanın adı");
    await user.click(screen.getByRole("link", { name: "Administratorlar" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/admins"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("settings saves exact locales with az immutable and clears dirty guard on success", async () => {
    let saved: unknown;
    handler = (p, i) => {
      if (p === "/settings" && i.method === "PATCH") {
        saved = JSON.parse(i.body as string);
        return response(
          { ...installation, ...(saved as object), version: 2 },
          200,
          '"2"',
        );
      }
    };
    setup("/settings");
    const user = userEvent.setup();
    const az = await screen.findByRole("checkbox", { name: "Azərbaycan dili" });
    expect((az as HTMLInputElement).disabled).toBe(true);
    await user.click(screen.getByRole("checkbox", { name: "Русский" }));
    await user.click(
      screen.getByRole("button", { name: "Tənzimləmələri saxla" }),
    );
    await screen.findByRole("status");
    expect(saved).toEqual({
      siteName: "Nümunə sayt",
      defaultLocale: "az",
      adminLocale: "az",
      enabledLocales: ["az", "en"],
    });
    await user.click(screen.getByRole("link", { name: "Administratorlar" }));
    expect(
      await screen.findByRole("heading", { name: "Administratorlar" }),
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("uses the backend opaque cursor and returns to first page", async () => {
    handler = (p) =>
      p === "/admins?limit=25"
        ? response({
            items: [admin],
            page: { hasMore: true, nextCursor: "opaque+/=" },
          })
        : p === "/admins?limit=25&cursor=opaque%2B%2F%3D"
          ? response({
              items: [{ ...admin, id: "second", name: "İkinci admin" }],
              page: { hasMore: false, nextCursor: null },
            })
          : undefined;
    setup("/admins");
    const user = userEvent.setup();
    await screen.findByText("Operator");
    await user.click(screen.getByRole("button", { name: "Növbəti →" }));
    expect(await screen.findByText("İkinci admin")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Növbəti →" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    await user.click(screen.getByRole("button", { name: "← Əvvəlki" }));
    expect(await screen.findByText("Operator")).toBeTruthy();
  });
  it("canceling navigation preserves unsaved admin input and keyboard label access", async () => {
    setup("/admins/owner-id");
    const user = userEvent.setup();
    const input = await screen.findByLabelText("Ad");
    await user.clear(input);
    await user.type(input, "Saxlanılmamış ad");
    await user.click(screen.getByRole("link", { name: "Siyahıya qayıt" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Geri qayıt" }));
    expect((input as HTMLInputElement).value).toBe("Saxlanılmamış ad");
    await user.click(input);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText("E-poçt"));
  });
});
