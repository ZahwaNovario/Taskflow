import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { isLocale, safeNextPath } from "@/lib/auth/next-path";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

/**
 * Auth callback (email verification + password recovery).
 * Supports both Supabase flows:
 *  - `?code=...` (PKCE — the default with @supabase/ssr and {{ .ConfirmationURL }})
 *  - `?token_hash=...&type=signup|recovery|email` (custom email templates)
 */
export async function GET(request: NextRequest, context: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await context.params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = safeNextPath(url.searchParams.get("next"), locale, `/${locale}/onboarding`);

  const supabase = await createClient();

  let verified = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verified = !error;
  } else if (tokenHash && type && ALLOWED_OTP_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({
      type: type as EmailOtpType,
      token_hash: tokenHash,
    });
    verified = !error;
  }

  if (!verified) {
    const target = next.endsWith("/reset-password")
      ? `/${locale}/forgot-password`
      : `/${locale}/login?error=link_expired`;
    return NextResponse.redirect(new URL(target, url.origin));
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
