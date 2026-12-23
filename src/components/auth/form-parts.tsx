"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { CircleAlert, CircleCheck, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FormError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-red-100 px-3 py-2.5 text-[13px] leading-[18px] font-medium text-red-700"
    >
      <CircleAlert aria-hidden className="mt-px size-4 shrink-0" strokeWidth={2} />
      <span>{message}</span>
    </p>
  );
}

export function FormSuccess({ message }: { message: string }) {
  return (
    <p
      role="status"
      className="flex items-start gap-2 rounded-xl bg-green-100 px-3 py-2.5 text-[13px] leading-[18px] font-medium text-green-700"
    >
      <CircleCheck aria-hidden className="mt-px size-4 shrink-0" strokeWidth={2} />
      <span>{message}</span>
    </p>
  );
}

type FormFieldProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  icon?: LucideIcon;
  hint?: string;
  invalid?: boolean;
};

export function FormField({ id, label, icon: Icon, hint, invalid = false, className, ...inputProps }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] leading-[18px] font-medium text-ink-700">
        {label}
      </label>
      <div
        className={cn(
          "flex h-11 items-center gap-2 rounded-[10px] border bg-white px-3 shadow-[0_1px_2px_rgba(27,26,23,0.03)] transition-shadow focus-within:border-cobalt-500 focus-within:shadow-[var(--focus-ring)]",
          invalid ? "border-red-600" : "border-line",
        )}
      >
        {Icon ? <Icon aria-hidden className="size-4 shrink-0 text-ink-500" strokeWidth={1.9} /> : null}
        <input
          id={id}
          className={cn(
            "h-full w-full min-w-0 bg-transparent text-[15px] leading-[22px] text-ink-900 outline-none placeholder:text-ink-500",
            className,
          )}
          {...inputProps}
        />
      </div>
      {hint ? <p className="text-[12px] leading-4 text-muted">{hint}</p> : null}
    </div>
  );
}

export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  className,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" block variant={variant} disabled={pending} className={className}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
