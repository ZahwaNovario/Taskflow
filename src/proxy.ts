import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { LOCALE_COOKIE, routing } from "@/i18n/routing";
import { refreshSession } from "@/lib/supabase/proxy";

const handleI18nRouting = createMiddleware(routing);

// Next.js 16 `proxy.ts` (the former middleware).
// 1. `/` goes to the stored language (NEXT_LOCALE cookie) or English — never Accept-Language (PRD I18N-01).
// 2. Refreshes the Supabase session cookie when needed (request + response cookies).
// 3. Applies next-intl locale routing / NEXT_LOCALE cookie handling for localized URLs.
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/") {
    const stored = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = stored === "id" || stored === "en" ? stored : routing.defaultLocale;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}`;
    return NextResponse.redirect(url);
  }

  const supabaseResponse = await refreshSession(request);

  const response = handleI18nRouting(request);

  for (const cookie of supabaseResponse.cookies.getAll()) {
    response.cookies.set(cookie);
  }

  return response;
}

export const config = {
  // Skip API routes, Next internals and anything that looks like a static file.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
