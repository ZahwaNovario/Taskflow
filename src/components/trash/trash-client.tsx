"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertTriangle, RotateCcw, Trash2 } from "lucide-react";

import { FormError, FormSuccess } from "@/components/auth/form-parts";
import { ModalCloseButton, TaskModal } from "@/components/tasks/task-modal";
import { Avatar, PriorityBadge, StatusBadge } from "@/components/tasks/task-badges";
import { Button } from "@/components/ui/button";
import { permanentlyDeleteTaskAction, restoreTaskAction } from "@/lib/tasks/actions";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/lib/validation/tasks";

export type TrashItem = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeName: string | null;
  deletedByName: string;
  /** Preformatted on the server ("2 hours ago") so hydration never disagrees. */
  deletedLabel: string;
};

type Notice = { tone: "ok" | "error"; text: string };

const STALE_ERRORS = new Set(["not_found", "forbidden", "task_not_deleted", "task_not_active"]);

export function TrashClient({
  locale,
  workspaceName,
  items,
  totalCount,
  page,
}: {
  locale: "en" | "id";
  workspaceName: string;
  items: TrashItem[];
  totalCount: number;
  page: number;
}) {
  const t = useTranslations("trash");
  const tt = useTranslations("tasks");
  const te = useTranslations("tasks.errors");
  const router = useRouter();

  const [notice, setNotice] = useState<Notice | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrashItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  async function handleRestore(item: TrashItem) {
    if (restoringId) return;
    setRestoringId(item.id);
    setNotice(null);
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("taskId", item.id);
    try {
      const result = await restoreTaskAction({}, formData);
      if (result.error) {
        setNotice({ tone: "error", text: te(result.error, { workspace: workspaceName }) });
        if (STALE_ERRORS.has(result.error)) router.refresh();
        return;
      }
      setNotice({ tone: "ok", text: t("noticeRestored") });
      router.refresh();
    } catch {
      setNotice({ tone: "error", text: te("generic") });
    } finally {
      setRestoringId(null);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget || deletePending) return;
    setDeletePending(true);
    setDeleteError(null);
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("taskId", deleteTarget.id);
    try {
      const result = await permanentlyDeleteTaskAction({}, formData);
      if (result.error) {
        setDeleteError(result.error);
        if (STALE_ERRORS.has(result.error)) router.refresh();
        return;
      }
      setDeleteTarget(null);
      setNotice({ tone: "ok", text: t("noticeDeleted") });
      router.refresh();
    } catch {
      setDeleteError("generic");
    } finally {
      setDeletePending(false);
    }
  }

  return (
    <div className="px-4 pt-6 pb-10 md:px-6 md:pt-5 xl:px-8 xl:pt-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="tf-kicker text-accent-text">{t("kicker", { workspace: workspaceName })}</p>
          <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.022em] md:text-[32px] md:leading-[36px] xl:text-[36px] xl:leading-[40px]">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-[560px] text-[14px] leading-[21px] text-fg-secondary">
            <span className="md:hidden">{t("subMobile")}</span>
            <span className="hidden md:inline">{t("sub")}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5 pt-1">
          <span className="inline-flex h-[30px] items-center gap-1.5 rounded-full border border-line bg-paper-50 px-3 text-[12px] leading-[16px] font-semibold text-ink-700">
            <Trash2 aria-hidden className="size-3.5" strokeWidth={2} />
            {t("ownerPill")}
          </span>
        </div>
      </div>

      {notice ? (
        <div className="mt-4 max-w-[720px]">
          {notice.tone === "ok" ? <FormSuccess message={notice.text} /> : <FormError message={notice.text} />}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] leading-5 font-semibold text-ink-900">{t("deletedTasks")}</h2>
          <span className="tf-kicker text-[10.5px]">{t("count", { count: totalCount })}</span>
        </div>
        <span className="tf-kicker hidden text-[10.5px] md:inline">{t("ownerPill")}</span>
      </div>

      {items.length === 0 ? (
        <div className="mt-2.5 flex flex-col items-center rounded-2xl border border-dashed border-paper-400 bg-white/60 px-4 py-12 text-center">
          <span aria-hidden className="grid size-14 place-items-center rounded-[16px] bg-paper-150 text-ink-600">
            <Trash2 className="size-6" strokeWidth={1.8} />
          </span>
          <p className="tf-kicker mt-4">{t("emptyKicker")}</p>
          <h2 className="tf-display mt-1.5 text-[26px] leading-[31px] md:text-[30px] md:leading-[35px]">{t("emptyTitle")}</h2>
          <p className="mt-2 max-w-[440px] text-[14px] leading-[22px] text-fg-secondary">{t("emptyBody")}</p>
        </div>
      ) : (
        <>
          <div className="mt-2.5 flex flex-col gap-2.5">
            {items.map((item) => {
              const restoring = restoringId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-card md:flex md:items-center md:justify-between md:gap-4 md:px-4 md:py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] leading-5 font-semibold text-ink-900">{item.title}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <StatusBadge status={item.status} label={tt(`status.${item.status}`)} />
                      <PriorityBadge priority={item.priority} label={tt(`priority.${item.priority}`)} />
                      {item.assigneeName ? (
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] leading-4 text-ink-600">
                          <Avatar name={item.assigneeName} className="size-5 text-[8.5px]" />
                          {item.assigneeName}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-[12.5px] leading-[18px] text-muted">
                      {t("deletedMeta", { name: item.deletedByName, when: item.deletedLabel })}
                    </p>
                  </div>
                  <div className="mt-3 flex shrink-0 flex-wrap items-center gap-2 md:mt-0">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleRestore(item)}
                      disabled={restoring || restoringId !== null}
                    >
                      <RotateCcw
                        aria-hidden
                        className={cn("size-[15px]", restoring && "animate-spin")}
                        strokeWidth={2}
                      />
                      {restoring ? t("restoring") : t("restore")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(item);
                      }}
                      disabled={restoring || restoringId !== null}
                      className="text-red-700 hover:bg-red-100 hover:text-red-700"
                    >
                      <Trash2 aria-hidden className="size-[15px]" strokeWidth={2} />
                      {t("deletePermanently")}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalCount > items.length ? (
            <div className="mt-3 flex justify-end px-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push(`/${locale}/trash?page=${page + 1}`)}
              >
                {t("loadMore")}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <p className="mt-5 flex items-start gap-2.5 rounded-2xl border border-paper-200 bg-paper-50 px-4 py-3.5 text-[12.5px] leading-[19px] text-ink-600">
        <RotateCcw aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-500" strokeWidth={1.9} />
        <span>
          <strong className="font-semibold text-ink-900">{t("noteBold")}</strong> {t("note")}
        </span>
      </p>

      {deleteTarget ? (
        <TaskModal
          labelledBy="perm-delete-title"
          role="alertdialog"
          onClose={() => {
            if (!deletePending) setDeleteTarget(null);
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <span aria-hidden className="grid size-11 place-items-center rounded-xl bg-red-100 text-red-700">
              <AlertTriangle className="size-5" strokeWidth={1.9} />
            </span>
            <ModalCloseButton onClose={() => setDeleteTarget(null)} />
          </div>
          <p className="tf-kicker mt-3.5">{t("confirmKicker")}</p>
          <h2 id="perm-delete-title" className="tf-display mt-1.5 text-[24px] leading-[29px] tracking-[-0.015em]">
            {t("confirmTitle")}
          </h2>
          <p className="mt-2 text-[14px] leading-[22px] text-fg-secondary">
            {t("confirmBody", { title: deleteTarget.title })}
          </p>
          {deleteError ? (
            <div className="mt-4">
              <FormError message={te(deleteError, { workspace: workspaceName })} />
            </div>
          ) : null}
          <div className="mt-5 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deletePending}>
              {t("cancel")}
            </Button>
            <Button type="button" variant="danger" onClick={handleDeleteConfirm} disabled={deletePending}>
              <Trash2 aria-hidden className="size-4" strokeWidth={2} />
              {deletePending ? t("deleting") : t("confirmBtn")}
            </Button>
          </div>
        </TaskModal>
      ) : null}
    </div>
  );
}
