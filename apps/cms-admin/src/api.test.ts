import { afterEach, describe, expect, it, vi } from "vitest";
import { request, ApiError, message, formatDate } from "./api";
afterEach(() => vi.restoreAllMocks());
describe("CMS adapter", () => {
  it("sends credential cookie requests and exact If-Match without storage", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ version: 2 }), {
        headers: { ETag: '"2"' },
      }),
    );
    const v = await request("/settings", {
      method: "PATCH",
      body: { siteName: "Yerli" },
      etag: '"1"',
    });
    expect(v.etag).toBe('"2"');
    expect(fetch).toHaveBeenCalledWith(
      "/api/v1/settings",
      expect.objectContaining({
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json", "If-Match": '"1"' },
        body: '{"siteName":"Yerli"}',
      }),
    );
  });
  it("retains machine/field errors and never translates a conflict as saved", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: "VERSION_CONFLICT",
            requestId: "request-id",
            fieldErrors: [
              { path: "siteName", code: "invalid", message: "invalid" },
            ],
          },
        }),
        { status: 412 },
      ),
    );
    try {
      await request("/settings");
      throw Error("Expected failure");
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).fields[0].path).toBe("siteName");
      expect(message(e)).toContain("başqa sessiyada");
    }
  });
  it("signals private session expiry and clears neither login form nor tokens into storage", async () => {
    const event = vi.fn();
    window.addEventListener("cms-session-expired", event);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("{}", { status: 401 }),
    );
    await expect(request("/admins")).rejects.toMatchObject({ status: 401 });
    expect(event).toHaveBeenCalledOnce();
    window.removeEventListener("cms-session-expired", event);
  });
  it("does not treat invalid login as authenticated-session expiry", async () => {
    const event = vi.fn();
    window.addEventListener("cms-session-expired", event);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("{}", { status: 401 }),
    );
    await expect(
      request("/auth/sign-in/email", { method: "POST", body: {} }),
    ).rejects.toMatchObject({ status: 401 });
    expect(event).not.toHaveBeenCalled();
    window.removeEventListener("cms-session-expired", event);
  });
  it("preserves cancellation and provides an actionable network error", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new DOMException("Cancelled", "AbortError"))
      .mockRejectedValueOnce(new TypeError("failed"));
    await expect(request("/admins")).rejects.toMatchObject({
      name: "AbortError",
    });
    await expect(request("/admins")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });
  });
  it("uses explicit numeric Baku date formatting at UTC boundary", () => {
    expect(formatDate("2026-10-16T21:30:00Z")).toBe("17.10.2026");
    expect(message(new ApiError(409, "LAST_ACTIVE_ADMIN"))).toContain(
      "Son aktiv administratoru",
    );
  });
});
