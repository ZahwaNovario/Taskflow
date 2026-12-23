"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Syncs the browser's local calendar day into the `tf_today` cookie so server-rendered
 * overdue / due-today filters follow the user's timezone (PRD VIEW-04). Refreshes once when the
 * server-rendered day differs from the local day.
 */
export function TodaySync({ today, hasCookie }: { today: string; hasCookie: boolean }) {
  const router = useRouter();

  useEffect(() => {
    const now = new Date();
    const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    const cookie = `tf_today=${local}; path=/; max-age=3600; samesite=lax${secure}`;
    if (local === today) {
      if (!hasCookie) document.cookie = cookie;
      return;
    }
    document.cookie = cookie;
    router.refresh();
  }, [today, hasCookie, router]);

  return null;
}
