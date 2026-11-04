import { NextResponse, type NextRequest } from "next/server";
export async function proxy(request: NextRequest) {
  const base = process.env.CITYLINE_CMS_ORIGIN;
  if (!base) return NextResponse.next();
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  if (!["az", "ru", "en"].includes(segments[0] ?? ""))
    return NextResponse.next();
  const slug = segments.slice(1).map(decodeURIComponent).join("/");
  try {
    const response = await fetch(
      `${base.replace(/\/$/, "")}/api/v1/public/entries?slug=${encodeURIComponent(slug)}`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error("Unavailable");
    const data = (await response.json()) as {
      items: { payload?: { builderPage?: unknown } }[];
    };
    if (!data.items.some((e) => e.payload?.builderPage))
      return new NextResponse(
        '<!doctype html><html lang="az"><meta name="robots" content="noindex"><title>Səhifə tapılmadı | Cityline</title><body><h1>Səhifə tapılmadı</h1><a href="/az">Ana səhifə</a></body></html>',
        {
          status: 404,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        },
      );
    return NextResponse.next();
  } catch {
    return new NextResponse(
      '<!doctype html><html lang="az"><meta name="robots" content="noindex"><title>Cityline</title><body><h1>Səhifə müvəqqəti əlçatan deyil</h1><p>Zəhmət olmasa, bir qədər sonra yenidən yoxlayın.</p></body></html>',
      {
        status: 503,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Retry-After": "60",
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
export const config = { matcher: ["/az/:path*", "/ru/:path*", "/en/:path*"] };
