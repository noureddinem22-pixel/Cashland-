import { NextResponse } from "next/server";
import { resolvePathLocale } from "./lib/i18n/translated-routes.js";

// The layout renders <html lang> before it knows the URL, so the proxy resolves
// the language actually served by the path (/es/..., /pt/..., /en/...) and the
// layout reads it back. Unknown paths resolve to the French default.
export function proxy(request) {
  const headers = new Headers(request.headers);
  headers.set("x-dahka-path-locale", resolvePathLocale(request.nextUrl.pathname));
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|sw.js|robots.txt|sitemap.xml).*)",
  ],
};
