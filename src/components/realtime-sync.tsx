"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { getBrowserClient } from "@/lib/supabase/browser";

/** Window event emitted before every realtime-driven or reconnect-driven resync. */
export const REALTIME_EVENT = "taskflow:realtime";

export type RealtimeTaskEvent = {
  eventType: "INSERT" | "UPDATE" | "DELETE" | "SYNC";
  taskId: string | null;
  at: number;
};

/**
 * Subscribes to Supabase Realtime Postgres Changes for public.tasks of the current workspace
 * (PRD VIEW-06 / RT-01..03). RLS on tasks decides which rows arrive, so a removed member stops
 * receiving events. Any event, channel recovery, tab focus or reconnect triggers router.refresh()
 * (debounced) and emits REALTIME_EVENT so the open task drawer can reload its own detail.
 */
export function RealtimeSync({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = getBrowserClient();
    let disposed = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pending: RealtimeTaskEvent | null = null;
    let lastRefresh = 0;
    let hadChannelError = false;

    function resync(event: RealtimeTaskEvent, delayMs: number) {
      pending = event;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (disposed || !pending) return;
        lastRefresh = Date.now();
        const detail = pending;
        pending = null;
        window.dispatchEvent(new CustomEvent<RealtimeTaskEvent>(REALTIME_EVENT, { detail }));
        router.refresh();
      }, delayMs);
    }

    async function start() {
      // The auth session must be loaded (and the access token pushed to Realtime) before the
      // channel joins; otherwise Postgres Changes joins with the anon key and RLS drops events.
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (token) await supabase.realtime.setAuth(token);
      } catch {
        // Fall through: supabase-js still retries auth on connect/heartbeat.
      }
      if (disposed) return;

      channel = supabase
        .channel(`workspace-tasks:${workspaceId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "tasks", filter: `workspace_id=eq.${workspaceId}` },
          (payload: { eventType?: string; new?: unknown; old?: unknown }) => {
            const row = (payload.new ?? payload.old ?? {}) as { id?: unknown };
            const eventType = String(payload.eventType ?? "UPDATE") as "INSERT" | "UPDATE" | "DELETE";
            resync(
              { eventType, taskId: typeof row.id === "string" ? row.id : null, at: Date.now() },
              250,
            );
          },
        )
        .subscribe((status: string) => {
          if (status === "SUBSCRIBED") {
            if (hadChannelError) {
              hadChannelError = false;
              resync({ eventType: "SYNC", taskId: null, at: Date.now() }, 50);
            }
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            hadChannelError = true;
          }
        });
    }

    void start();

    function requestSync(delayMs: number) {
      // Collapse rapid focus/visibility events into one refresh.
      if (Date.now() - lastRefresh < 1500) return;
      resync({ eventType: "SYNC", taskId: null, at: Date.now() }, delayMs);
    }

    function onVisibility() {
      if (document.visibilityState === "visible") requestSync(200);
    }
    function onFocus() {
      requestSync(200);
    }
    function onOnline() {
      supabase.realtime.connect();
      resync({ eventType: "SYNC", taskId: null, at: Date.now() }, 100);
    }

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);

    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [workspaceId, router]);

  return null;
}
