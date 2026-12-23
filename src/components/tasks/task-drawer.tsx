"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2, X } from "lucide-react";

import { FormError } from "@/components/auth/form-parts";
import { REALTIME_EVENT, type RealtimeTaskEvent } from "@/components/realtime-sync";
import { Button } from "@/components/ui/button";
import { getTaskDetailAction } from "@/lib/tasks/actions";
import type { TaskDetailPayload } from "@/lib/tasks/types";
import { useDialogFocus } from "@/lib/use-dialog-focus";

import { TaskDetailClient } from "./task-detail-client";

/**
 * Task drawer/sheet opened from the board and list: side drawer on tablet/desktop (480/560px),
 * full-screen sheet on mobile. Mount with `key={taskId}` so each task gets a fresh load.
 */
export function TaskDrawer({
  locale,
  workspaceName,
  taskId,
  onClose,
  onChanged,
  onDeleted,
}: {
  locale: "en" | "id";
  workspaceName: string;
  taskId: string;
  onClose: () => void;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const t = useTranslations("tasks");
  const te = useTranslations("tasks.errors");
  const unknownLabel = t("activity.unknownMember");

  const [detail, setDetail] = useState<TaskDetailPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [remoteNotice, setRemoteNotice] = useState(false);
  const requestRef = useRef(0);
  const suppressRealtimeUntilRef = useRef(0);
  const drawerRef = useRef<HTMLElement>(null);
  useDialogFocus(drawerRef);

  const run = useCallback(async () => {
    const requestId = ++requestRef.current;
    try {
      const result = await getTaskDetailAction(taskId, unknownLabel);
      if (requestId !== requestRef.current) return;
      if (result.ok) {
        setDetail(result.detail);
        setError(null);
      } else {
        setDetail(null);
        setError(result.error);
      }
    } catch {
      if (requestId === requestRef.current) setError("generic");
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [taskId, unknownLabel]);

  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestRef.current;
    getTaskDetailAction(taskId, unknownLabel)
      .then((result) => {
        if (cancelled || requestId !== requestRef.current) return;
        if (result.ok) {
          setDetail(result.detail);
          setError(null);
        } else {
          setDetail(null);
          setError(result.error);
        }
      })
      .catch(() => {
        if (!cancelled && requestId === requestRef.current) setError("generic");
      })
      .finally(() => {
        if (!cancelled && requestId === requestRef.current) setLoading(false);
      });
    return () => {
      cancelled = true;
      requestRef.current += 1;
    };
  }, [taskId, unknownLabel]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The delete confirmation dialog sits above the drawer and handles its own Escape.
      if (event.key === "Escape" && !document.querySelector('[role="alertdialog"]')) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const reload = useCallback(async () => {
    // Ignore the realtime echo of our own save; the reload below already fetches it.
    suppressRealtimeUntilRef.current = Date.now() + 2500;
    setRemoteNotice(false);
    await run();
    onChanged();
  }, [run, onChanged]);

  // Another session changed a task: reload the open drawer (latest server state wins; the form
  // resets through TaskDetailClient's prop sync) and tell the viewer what happened.
  useEffect(() => {
    const onRealtime = (event: Event) => {
      const detailEvent = (event as CustomEvent<RealtimeTaskEvent>).detail;
      if (!detailEvent) return;
      if (Date.now() < suppressRealtimeUntilRef.current) return;
      if (detailEvent.taskId !== taskId && detailEvent.taskId !== null) return;
      if (detailEvent.eventType !== "SYNC") setRemoteNotice(true);
      void run();
    };
    window.addEventListener(REALTIME_EVENT, onRealtime);
    return () => window.removeEventListener(REALTIME_EVENT, onRealtime);
  }, [taskId, run]);

  const retry = () => {
    setLoading(true);
    setError(null);
    void run();
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink-950/55" onMouseDown={onClose} aria-hidden />
      <aside
        ref={drawerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t("detail.drawerLabel")}
        className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-paper-100 outline-none md:inset-y-0 md:right-0 md:left-auto md:w-[480px] md:border-l md:border-line md:shadow-raised xl:w-[560px]"
      >
        {loading ? (
          <div className="flex flex-1 items-center justify-center p-8">
            <p role="status" className="tf-kicker flex items-center gap-2">
              <Loader2 aria-hidden className="size-4 animate-spin" strokeWidth={2} />
              {t("detail.loading")}
            </p>
          </div>
        ) : detail ? (
          <div className="flex flex-1 flex-col">
            {remoteNotice ? (
              <p
                role="status"
                className="mx-4 mt-4 rounded-xl bg-[var(--feedback-info-soft)] px-3 py-2.5 text-[12.5px] leading-[18px] font-medium text-[var(--feedback-info)] md:mx-6 md:mt-5"
              >
                {t("detail.remoteUpdated")}
              </p>
            ) : null}
            <TaskDetailClient
              embedded
              locale={locale}
              workspaceName={workspaceName}
              task={detail.task}
              members={detail.members}
              activities={detail.activities}
              permissions={detail.permissions}
              onClose={onClose}
              onReload={reload}
              onDeleted={onDeleted}
            />
          </div>
        ) : (
          <div className="p-5 md:p-6">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label={t("close")}
                title={t("close")}
                className="tf-focusable grid size-9 cursor-pointer place-items-center rounded-[10px] border border-line bg-white text-ink-600 hover:bg-paper-200 hover:text-ink-900"
              >
                <X aria-hidden className="size-[18px]" strokeWidth={1.9} />
              </button>
            </div>
            <div className="mt-3">
              <FormError message={te(error ?? "generic", { workspace: workspaceName })} />
            </div>
            <div className="mt-4">
              <Button type="button" variant="secondary" onClick={retry}>
                {t("tryAgain")}
              </Button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
