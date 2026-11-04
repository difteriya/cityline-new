import { afterEach, expect, it, vi } from "vitest";
import { renderHook, waitFor, cleanup, act } from "@testing-library/react";
import { useResource } from "./App";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("aborts previous resource and prevents a late response from replacing the new page", async () => {
  let resolveOld!: (r: Response) => void;
  let oldSignal: AbortSignal | undefined;
  vi.spyOn(globalThis, "fetch").mockImplementation((url, init) => {
    if (String(url).endsWith("/first")) {
      oldSignal = init?.signal as AbortSignal;
      return new Promise((resolve) => {
        resolveOld = resolve;
      });
    }
    return Promise.resolve(new Response(JSON.stringify({ name: "New page" })));
  });
  const { result, rerender } = renderHook(
    ({ path }) => useResource<{ name: string }>(path),
    { initialProps: { path: "/first" } },
  );
  rerender({ path: "/second" });
  await waitFor(() => expect(result.current.value?.data.name).toBe("New page"));
  expect(oldSignal?.aborted).toBe(true);
  await act(async () => {
    resolveOld(new Response(JSON.stringify({ name: "Old page" })));
    await Promise.resolve();
  });
  expect(result.current.value?.data.name).toBe("New page");
});
it("resource error can be retried without retaining a stale list", async () => {
  vi.spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response("{}", { status: 503 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ name: "Restored" })));
  const { result } = renderHook(() => useResource<{ name: string }>("/admins"));
  await waitFor(() => expect(result.current.error).toBeTruthy());
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.value?.data.name).toBe("Restored"));
  expect(result.current.error).toBeUndefined();
});
