import { type NextRequest, NextResponse } from "next/server";
import { LOCALE_COOKIE, LOCALE_PARAM, isLocale, resolveLocale } from "./i18n/config";

const ONE_YEAR = 60 * 60 * 24 * 365;

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const [, first] = pathname.split("/");

  // İç `/ru/...` adresleri dışarıya açılmaz; tek biçim `?lang=ru`.
  if (isLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(first.length + 1) || "/";
    url.searchParams.set(LOCALE_PARAM, first);
    return NextResponse.redirect(url, 308);
  }

  const query = searchParams.get(LOCALE_PARAM);
  const locale = resolveLocale({
    query,
    cookie: request.cookies.get(LOCALE_COOKIE)?.value,
    host: request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
  });

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.rewrite(url);

  // Kullanıcının açık seçimi kalıcı olur.
  if (isLocale(query)) {
    response.cookies.set(LOCALE_COOKIE, query, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
