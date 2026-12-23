import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/** Shared control shell for task forms (Editorial Desk inputs, selects and textareas). */
export const TASK_CONTROL =
  "w-full rounded-[10px] border border-line bg-white px-3 text-[14px] leading-5 text-ink-900 shadow-[0_1px_2px_rgba(27,26,23,0.03)] outline-none transition-shadow placeholder:text-ink-500 focus:border-cobalt-500 focus:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-paper-200 disabled:bg-paper-150 disabled:text-ink-600";

export function TaskField({
  id,
  label,
  optional,
  hint,
  trailing,
  className,
  children,
}: {
  id: string;
  label: string;
  optional?: string;
  hint?: string;
  trailing?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="flex items-center gap-1.5 text-[13px] leading-[18px] font-medium text-ink-700">
          {label}
          {optional ? <span className="font-normal text-muted">{optional}</span> : null}
        </label>
        {trailing}
      </div>
      {children}
      {hint ? <p className="text-[12px] leading-4 text-muted">{hint}</p> : null}
    </div>
  );
}

export function TaskInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(TASK_CONTROL, "h-10", className)} {...props} />;
}

export function TaskSelect({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(TASK_CONTROL, "h-10 cursor-pointer appearance-none pr-8", className)} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-ink-500"
        strokeWidth={2}
      />
    </div>
  );
}

export function TaskTextarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(TASK_CONTROL, "min-h-[112px] resize-y py-2.5 leading-[21px]", className)} {...props} />;
}
