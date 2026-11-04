export type Actor = { id: string; role: "admin" };
export type Admin = {
  id: string;
  name: string;
  email: string;
  role: "admin";
  active: boolean;
  version: number;
  createdAt: string;
};
export type Locale = "az" | "ru" | "en";
export type Installation = {
  id: string;
  siteName: string;
  defaultLocale: "az";
  enabledLocales: Locale[];
  adminLocale: "az";
  version: number;
  coreVersion: string;
  createdAt: string;
  centralCatalogRef: string | null;
};
export type Page<T> = {
  items: T[];
  page: { nextCursor: string | null; hasMore: boolean };
};
export type Resource<T> = { data: T; etag: string };
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public fields: { path: string; code: string; message: string }[] = [],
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
): Promise<Resource<T>> {
  let response: Response;
  try {
    response = await fetch("/api/v1" + path, {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      signal: options.signal,
      headers: {
        ...(options.body === undefined
          ? {}
          : { "Content-Type": "application/json" }),
        ...(options.etag ? { "If-Match": options.etag } : {}),
      },
      ...(options.body === undefined
        ? {}
        : { body: JSON.stringify(options.body) }),
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK_ERROR");
  }
  const value = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !path.includes("sign-in"))
      window.dispatchEvent(new Event("cms-session-expired"));
    throw new ApiError(
      response.status,
      value.error?.code ?? "REQUEST_FAILED",
      value.error?.fieldErrors ?? [],
      value.error?.requestId,
    );
  }
  return { data: value, etag: response.headers.get("ETag") ?? "" };
}
export function message(error: unknown) {
  if (!(error instanceof ApiError))
    return "Sorğu tamamlanmadı. Yenidən cəhd edin.";
  if (error.status === 412 || error.status === 428)
    return "Məlumat başqa sessiyada dəyişib. Yazdıqlarınız saxlanılıb. Son versiyanı yoxlayın.";
  if (error.status === 429)
    return "Çox sayda cəhd edildi. Bir qədər sonra yenidən yoxlayın.";
  if (error.code === "LAST_ACTIVE_ADMIN")
    return "Son aktiv administratoru deaktiv etmək olmaz. Əvvəl başqa administratoru aktivləşdirin.";
  if (
    error.code === "CONFLICT" ||
    error.code === "EMAIL_EXISTS" ||
    error.code === "EMAIL_IN_USE" ||
    error.code === "DUPLICATE_EMAIL"
  )
    return "Bu e-poçt ünvanı ilə yerli hesab artıq mövcuddur.";
  if (error.status === 401)
    return "E-poçt və ya şifrə yanlışdır, yaxud hesab aktiv deyil.";
  if (error.status === 422) return "Daxil etdiyiniz məlumatları yoxlayın.";
  if (error.status === 403)
    return "Sorğuya icazə verilmir. Yerli CMS ünvanını və sessiyanı yoxlayın.";
  if (error.status === 404) return "Məlumat tapılmadı.";
  if (error.status === 0)
    return "Serverlə əlaqə qurulmadı. Bağlantını yoxlayıb yenidən cəhd edin.";
  return "Əməliyyat tamamlanmadı. Yenidən cəhd edin.";
}
export function formatDate(value: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Baku",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(new Date(value));
  const p = (t: string) => parts.find((v) => v.type === t)?.value;
  return `${p("day")}.${p("month")}.${p("year")}`;
}
