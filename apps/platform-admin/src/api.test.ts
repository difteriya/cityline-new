import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { allPages, ApiError, errorText, request, safeUrl } from "./api";
afterEach(() => vi.unstubAllGlobals());
describe("API adapter", () => {
  it("uses HttpOnly-cookie transport, JSON and exact If-Match without auth headers", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response('{"id":"ok"}', { headers: { ETag: '"3"' } }),
      );
    vi.stubGlobal("fetch", fetch);
    const r = await request("/projects/1", {
      method: "PATCH",
      body: { name: "A" },
      etag: '"2"',
    });
    expect(r.etag).toBe('"3"');
    expect(fetch.mock.calls[0][1]).toMatchObject({
      credentials: "include",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "If-Match": '"2"' },
    });
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty("Authorization");
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty("Origin");
  });
  it("fetches every cursor page without treating the first page as complete", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              items: [1],
              page: { hasMore: true, nextCursor: "a+b/=" },
            }),
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              items: [2],
              page: { hasMore: false, nextCursor: null },
            }),
          ),
        ),
    );
    expect(await allPages("/projects")).toEqual([1, 2]);
    expect(vi.mocked(fetch).mock.calls[1][0]).toContain("cursor=a%2Bb%2F%3D");
  });
  it("preserves 412 identity and safe request ID", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "VERSION_MISMATCH", requestId: "test-id" },
          }),
          { status: 412 },
        ),
      ),
    );
    await expect(
      request("/customers/a", { method: "PATCH", body: {} }),
    ).rejects.toMatchObject({ status: 412, requestId: "test-id" });
    expect(errorText(new ApiError(412, "VERSION_MISMATCH"))).toContain(
      "Daxil etdikləriniz qorunub",
    );
  });
  it("announces session expiration for protected endpoints", async () => {
    const listener = vi.fn();
    window.addEventListener("session-expired", listener);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 401 })),
    );
    await expect(request("/me")).rejects.toMatchObject({ status: 401 });
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener("session-expired", listener);
  });
  it("rejects executable, credential and secret-bearing URLs", () => {
    for (const s of [
      "javascript:alert(1)",
      "https://user:pass@example.test",
      "https://a.test/?token=secret",
      "https://a.test/#secret",
      "not url",
    ])
      expect(safeUrl(s)).toBeNull();
    expect(safeUrl("https://a.test/admin")).toBe("https://a.test/admin");
  });
  it("maps network failure without exposing internals", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("internal detail")),
    );
    await expect(request("/projects")).rejects.toMatchObject({
      status: 0,
      code: "NETWORK",
    });
  });
});
