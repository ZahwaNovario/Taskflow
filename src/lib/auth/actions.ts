"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { LOCALE_COOKIE } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { getOrigin } from "@/lib/url";
import {
  emailSchema,
  forgotPasswordSchema,
  localeSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  workspaceNameSchema,
} from "@/lib/validation/auth";

import type { AuthFormState } from "./form-state";
import { safeNextPath } from "./next-path";

function localeFrom(formData: FormData): "en" | "id" {
  const parsed = localeSchema.safeParse(formData.get("locale"));
  return parsed.success ? parsed.data : "en";
}

type SupabaseAuthError = { code?: string; message?: string } | null | undefined;

/** Map Supabase Auth errors to stable i18n keys (auth.errors.*). */
function mapAuthError(error: SupabaseAuthError): string {
  if (!error) return "generic";
  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) return "invalid_credentials";
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) return "email_not_confirmed";
  if (code === "user_already_exists" || code === "email_exists" || message.includes("already registered")) return "email_taken";
  if (code === "weak_password" || message.includes("password should be") || message.includes("password is too short")) return "weak_password";
  if (code === "email_address_invalid" || code === "email_address_not_authorized" || message.includes("invalid email") || message.includes("unable to validate email")) return "invalid_email";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || message.includes("rate limit") || message.includes("too many")) return "rate_limited";
  if (code === "otp_expired" || code === "flow_state_expired" || message.includes("expired")) return "session_expired";
  return "generic";
}

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeFrom(formData);
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const emailValue = String(formData.get("email") ?? "");
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { error: field === "email" ? "invalid_email" : "invalid_input", values: { email: emailValue } };
  }

  const supabase = await createClient();
  const { data: signInData, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: mapAuthError(error), values: { email: emailValue } };

  // I18N-02: at sign-in the profile language wins over the browser/URL choice and is written
  // back to the NEXT_LOCALE cookie. An explicit `next` deep link (e.g. an invitation) keeps
  // its own locale; the plain `/{locale}/board` default follows the profile.
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("locale")
    .eq("id", signInData.user?.id ?? "")
    .maybeSingle();
  const profileLocale = profileRow?.locale === "id" ? "id" : "en";
  const requestedNext = String(formData.get("next") ?? "");
  const isDefaultNext = requestedNext === "" || requestedNext === `/${locale}/board`;
  const target = isDefaultNext ? `/${profileLocale}/board` : safeNextPath(requestedNext, locale, `/${profileLocale}/board`);
  const targetLocale = target.startsWith("/id/") || target === "/id" ? "id" : "en";

  try {
    (await cookies()).set(LOCALE_COOKIE, targetLocale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  } catch {
    // Cookie writes can fail in edge cases; the localized URL still carries the language.
  }

  revalidatePath("/", "layout");
  redirect(target);
}

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeFrom(formData);
  const parsed = signUpSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const signupValues = {
    displayName: String(formData.get("displayName") ?? ""),
    email: String(formData.get("email") ?? ""),
  };
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const code =
      field === "displayName" ? "name_required" : field === "email" ? "invalid_email" : field === "password" ? "weak_password" : "invalid_input";
    return { error: code, values: signupValues };
  }

  const origin = await getOrigin();
  const supabase = await createClient();
  const next = safeNextPath(formData.get("next"), locale, `/${locale}/onboarding`);
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${origin}/${locale}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: mapAuthError(error), values: signupValues };

  revalidatePath("/", "layout");
  if (data.session) redirect(next);
  const defaultNext = `/${locale}/onboarding`;
  const nextParam = next === defaultNext ? "" : `&next=${encodeURIComponent(next)}`;
  redirect(`/${locale}/check-email?email=${encodeURIComponent(parsed.data.email)}${nextParam}`);
}

export async function signOutAction(formData: FormData): Promise<void> {
  const locale = localeFrom(formData);
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  // Optional return path (e.g. back to an invitation link after switching accounts).
  redirect(safeNextPath(formData.get("redirect"), locale, `/${locale}/login`));
}

export async function resendVerificationAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeFrom(formData);
  const parsed = emailSchema.safeParse(formData.get("email") ?? "");
  if (!parsed.success) return { error: "invalid_email" };

  const origin = await getOrigin();
  const next = safeNextPath(formData.get("next"), locale, `/${locale}/onboarding`);
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data,
    options: { emailRedirectTo: `${origin}/${locale}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: mapAuthError(error) };
  return { error: null, ok: true };
}

export async function requestPasswordResetAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeFrom(formData);
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  const forgotEmail = String(formData.get("email") ?? "");
  if (!parsed.success) return { error: "invalid_email", values: { email: forgotEmail } };

  const origin = await getOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/${locale}/auth/confirm?next=/${locale}/reset-password`,
  });
  if (error) return { error: mapAuthError(error), values: { email: forgotEmail } };
  return { error: null, ok: true };
}

export async function resetPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeFrom(formData);
  const parsed = resetPasswordSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) return { error: "weak_password" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "session_expired" };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: mapAuthError(error) };

  revalidatePath("/", "layout");
  redirect(`/${locale}/board`);
}

export async function createWorkspaceAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeFrom(formData);
  const rawName = String(formData.get("name") ?? "");
  const parsed = workspaceNameSchema.safeParse(rawName);
  if (!parsed.success) return { error: "invalid_name", values: { name: rawName } };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "session_expired", values: { name: rawName } };

  const { error } = await supabase.rpc("create_workspace", { p_name: parsed.data });
  if (error) {
    const message = error.message ?? "";
    if (message.includes("ALREADY_IN_WORKSPACE")) {
      revalidatePath("/", "layout");
      redirect(`/${locale}/board`);
    }
    if (message.includes("INVALID_INPUT")) return { error: "invalid_name", values: { name: rawName } };
    if (message.includes("UNAUTHENTICATED")) return { error: "session_expired", values: { name: rawName } };
    return { error: "generic", values: { name: rawName } };
  }

  revalidatePath("/", "layout");
  redirect(`/${locale}/board`);
}

/** Persist the language choice on the signed-in user's profile (profiles.locale). */
export async function syncLocaleAction(locale: string): Promise<void> {
  const parsed = localeSchema.safeParse(locale);
  if (!parsed.success) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return;

  await supabase.rpc("update_my_profile", {
    p_display_name: profile.display_name,
    p_locale: parsed.data,
  });
}
