export type Actor = { id: string; role: "superadmin" | "customer" };
export type Customer = {
  id: string;
  displayName: string;
  contacts: { email?: string; phone?: string };
  cooperationStatus: string;
  active: boolean;
  createdAt: string;
  version: number;
};
export type Project = {
  id: string;
  name: string;
  publicUrl: string;
  cmsUrl: string;
  customerId?: string;
  projectStatus?: string;
  createdAt?: string;
  version?: number;
  connectionSummary?: { status: string; launchAvailable: boolean };
};
export type User = {
  id: string;
  name: string;
  email: string;
  active: boolean;
  role: string;
  version: number;
};
export type Page<T> = {
  items: T[];
  page: { hasMore: boolean; nextCursor: string | null };
};
export type Result<T> = { data: T; etag: string | null };
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public requestId?: string,
  ) {
    super(code);
  }
}
export async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    etag?: string;
    signal?: AbortSignal;
  } = {},
): Promise<Result<T>> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      signal: options.signal,
      headers: {
        ...(options.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
        ...(options.etag ? { "If-Match": options.etag } : {}),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/"))
      window.dispatchEvent(new Event("session-expired"));
    throw new ApiError(
      response.status,
      data?.error?.code ?? "UNKNOWN",
      data?.error?.requestId,
    );
  }
  return { data, etag: response.headers.get("etag") };
}
export async function allPages<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ limit: "100" });
    if (cursor) query.set("cursor", cursor);
    const { data } = await request<Page<T>>(`${path}?${query}`, { signal });
    items.push(...data.items);
    cursor = data.page.hasMore ? data.page.nextCursor : null;
    if (data.page.hasMore && !cursor) throw new ApiError(0, "PAGINATION");
  } while (cursor);
  return items;
}
export function safeUrl(value: string) {
  try {
    const u = new URL(value);
    return ["http:", "https:"].includes(u.protocol) &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash
      ? u.href
      : null;
  } catch {
    return null;
  }
}
export function errorText(e: unknown) {
  if (!(e instanceof ApiError))
    return "Əməliyyat tamamlanmadı. Yenidən cəhd edin.";
  return (
    (
      {
        0: "Serverlə əlaqə qurulmadı. Bağlantını yoxlayın.",
        401: "E-poçt və ya şifrə yanlışdır, yaxud hesab əlçatan deyil.",
        403: "Bu əməliyyata icazəniz yoxdur.",
        404: "Məlumat tapılmadı və ya girişiniz yoxdur.",
        409: "Məlumat artıq mövcuddur və ya əməliyyatla ziddiyyət təşkil edir.",
        412: "Məlumat başqa sessiyada dəyişib. Daxil etdikləriniz qorunub. Yeni versiyanı açmaq üçün yeniləyin.",
        422: "Daxil etdiyiniz məlumatları yoxlayın.",
        428: "Redaktə versiyası yoxdur. Səhifəni yeniləyin.",
        429: "Çox sayda sorğu göndərilib. Bir qədər sonra cəhd edin.",
        503: "Xidmət müvəqqəti əlçatan deyil.",
      } as Record<number, string>
    )[e.status] ?? "Əməliyyat tamamlanmadı. Yenidən cəhd edin."
  );
}
