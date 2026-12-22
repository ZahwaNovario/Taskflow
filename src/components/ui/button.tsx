import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// shadcn/ui Button customised to the Editorial Desk tokens (docs/design/components.md).
// Primary labels always use white on persimmon-600 (4.91:1).
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border border-transparent text-[14px] leading-5 font-semibold whitespace-nowrap transition-colors outline-none select-none focus-visible:border-[var(--border-focus)] focus-visible:shadow-[var(--focus-ring)] disabled:pointer-events-none disabled:border-paper-300 disabled:bg-paper-200 disabled:text-ink-400 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "border-persimmon-600 bg-persimmon-600 text-white shadow-[0_1px_2px_rgba(27,26,23,0.16),inset_0_1px_0_rgba(255,255,255,0.14)] hover:border-persimmon-700 hover:bg-persimmon-700",
        secondary:
          "border-paper-300 bg-white text-ink-900 shadow-[0_1px_2px_rgba(27,26,23,0.04)] hover:border-paper-400 hover:bg-paper-50",
        ghost: "text-ink-600 hover:bg-paper-200 hover:text-ink-900",
        danger:
          "border-red-600 bg-red-600 text-white shadow-[0_1px_2px_rgba(27,26,23,0.14)] hover:border-red-700 hover:bg-red-700",
      },
      size: {
        sm: "h-8 px-3 text-[13px] leading-[18px]",
        default: "h-10 px-4",
        lg: "h-12 rounded-xl px-5 text-[15px] leading-[22px]",
      },
      block: {
        true: "w-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  block,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
