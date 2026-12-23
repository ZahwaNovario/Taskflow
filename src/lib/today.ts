import "server-only";

import { cookies } from "next/headers";

import { isDateOnly } from "@/lib/validation/tasks";

/** Cookie written by the client (TodaySync) with the browser's local calendar day (YYYY-MM-DD). */
export const TODAY_COOKIE = "tf_today";

function utcToday(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;
}

/**
 * The user's calendar day for overdue / due-today logic (PRD VIEW-04).
 * The browser sends its local date via the `tf_today` cookie; until that cookie exists (or if it
 * is stale) we fall back to the UTC date. Cookies are only ±1 day from UTC across all time zones.
 */
export async function getTodayInfo(): Promise<{ today: string; hasCookie: boolean }> {
  const store = await cookies();
  const raw = store.get(TODAY_COOKIE)?.value;
  const fallback = utcToday();
  if (!raw || !isDateOnly(raw)) return { today: fallback, hasCookie: false };

  const diff = Math.abs(Date.parse(`${raw}T00:00:00Z`) - Date.parse(`${fallback}T00:00:00Z`));
  if (Number.isNaN(diff) || diff > 2 * 86_400_000) return { today: fallback, hasCookie: true };
  return { today: raw, hasCookie: true };
}
