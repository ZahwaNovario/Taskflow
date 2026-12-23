"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

import { useDialogFocus } from "@/lib/use-dialog-focus";
import { cn } from "@/lib/utils";

/**
 * Responsive Editorial Desk modal: bottom sheet on mobile (<768px), centred dialog on tablet/desktop.
 * Closes on Escape, scrim click or the explicit close button.
 */
export function TaskModal({
  labelledBy,
  role = "dialog",
  onClose,
  wide = false,
  children,
}: {
  labelledBy: string;
  role?: "dialog" | "alertdialog";
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/60 md:items-center md:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn(
          "max-h-[92dvh] w-full overflow-y-auto rounded-t-[20px] border border-white/60 bg-paper-50 p-5 shadow-raised md:max-h-[calc(100dvh-2rem)] md:rounded-[20px] md:p-7",
          wide ? "md:max-w-[600px]" : "md:max-w-[500px]",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function ModalCloseButton({ onClose }: { onClose: () => void }) {
  const t = useTranslations("tasks");
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={t("close")}
      title={t("close")}
      className="tf-focusable grid size-9 shrink-0 cursor-pointer place-items-center rounded-[10px] text-ink-600 hover:bg-paper-200 hover:text-ink-900"
    >
      <X aria-hidden className="size-[18px]" strokeWidth={1.9} />
    </button>
  );
}
