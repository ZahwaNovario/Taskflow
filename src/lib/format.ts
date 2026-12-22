function toDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  // Date-only strings (due dates) are calendar days, not instants: parse them in local time
  // so a UTC-midnight timestamp never shifts to the previous day in western timezones.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  return new Date(value);
}

function intlLocale(locale: string): string {
  return locale === "id" ? "id-ID" : "en-GB";
}

/** Format timestamps/dates for display in the active locale (en-GB → "Fri, 25 Dec 2026", id-ID → "Jum, 25 Des 2026"). */
export function formatDate(
  value: string | Date,
  locale: string,
  options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", year: "numeric" },
): string {
  return new Intl.DateTimeFormat(intlLocale(locale), options).format(toDate(value));
}

/** Short date + time for activity entries ("20 Dec, 09:15"). */
export function formatDateTime(value: string | Date, locale: string): string {
  return formatDate(value, locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Join phrases with the active locale's conjunction ("A, B and C" / "A, B, dan C"). */
export function formatList(items: string[], locale: string): string {
  return new Intl.ListFormat(intlLocale(locale), { style: "long", type: "conjunction" }).format(items);
}

/** Relative time for recent timestamps ("2 hours ago" / "2 jam yang lalu", "yesterday" / "kemarin"); older falls back to a date. */
export function formatRelative(value: string | Date, locale: string, now: Date = new Date()): string {
  const date = toDate(value);
  const diffSeconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(diffSeconds);
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  if (abs < 60) return rtf.format(diffSeconds, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60), "minute");
  if (abs < 86_400) return rtf.format(Math.round(diffSeconds / 3600), "hour");
  if (abs < 7 * 86_400) return rtf.format(Math.round(diffSeconds / 86_400), "day");
  return formatDate(value, locale, { day: "numeric", month: "short", year: "numeric" });
}
