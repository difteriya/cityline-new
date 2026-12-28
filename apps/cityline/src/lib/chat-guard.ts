const windows = new Map<string, { count: number; until: number }>();
/** Per-process limiter; a shared limiter is needed when several instances run. */
export function limited(key: string, max: number, ms: number): boolean {
  const now = Date.now();
  if (windows.size > 5000)
    for (const [k, v] of windows) if (v.until < now) windows.delete(k);
  const current = windows.get(key);
  if (!current || current.until < now) {
    windows.set(key, { count: 1, until: now + ms });
    return false;
  }
  return ++current.count > max;
}
export const clientKey = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
/** Same-site JSON only, with a small body limit. */
export async function readJson(request: Request): Promise<unknown | null> {
  const origin = request.headers.get("origin");
  if (!origin || !request.headers.get("content-type")?.startsWith("application/json"))
    return null;
  try {
    if (new URL(origin).host !== request.headers.get("host")) return null;
    const body = await request.text();
    return body.length > 4000 ? null : JSON.parse(body);
  } catch {
    return null;
  }
}
export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
