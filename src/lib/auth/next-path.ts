import { routing } from "@/i18n/routing";

const LOCALES = routing.locales as readonly string[];

/** Validate a locale value, falling back to the default locale (never interpolate untrusted params into redirects). */
export function normalizeLocale(value: unknown): string {
  return typeof value === "string" && LOCALES.includes(value) ? value : routing.defaultLocale;
}

/**
 * Only allow redirects to paths inside the current locale of this app.
 * Anything else (absolute URLs, protocol-relative URLs, other locales) falls back.
 */
export function safeNextPath(value: FormDataEntryValue | string | null | undefined, locale: string, fallback: string): string {
  const safeLocale = normalizeLocale(locale);
  const raw = typeof value === "string" ? value : "";
  const valid =
    raw.startsWith(`/${safeLocale}/`) &&
    !raw.includes("//") &&
    !raw.includes("\\") &&
    !raw.includes("\n") &&
    !raw.includes("\r");
  return valid ? raw : fallback;
}

export function isLocale(value: unknown): value is (typeof routing.locales)[number] {
  return typeof value === "string" && (routing.locales as readonly string[]).includes(value);
}

/** Build a login URL that returns to `nextPath` after signing in. */
export function loginHref(locale: string, nextPath: string): string {
  const safeLocale = normalizeLocale(locale);
  const target = safeNextPath(nextPath, safeLocale, `/${safeLocale}/board`);
  return `/${safeLocale}/login?next=${encodeURIComponent(target)}`;
}
