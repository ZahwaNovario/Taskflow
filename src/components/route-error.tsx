"use client";

import { RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

/** Localized route-level error panel (auth, onboarding, invite, and app pages). */
export function RouteError({ reset }: { reset: () => void }) {
  const t = useTranslations("errors");

  return (
    <div role="alert" className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10 text-fg">
      <div className="w-full max-w-[460px] rounded-2xl border border-paper-200 bg-paper-50 p-6 shadow-raised md:p-8">
        <p className="tf-kicker text-accent-text">Taskflow</p>
        <h1 className="tf-display mt-2 text-[28px] leading-[33px] tracking-[-0.018em] md:text-[32px] md:leading-[38px]">
          {t("title")}
        </h1>
        <p className="mt-2 text-[14px] leading-[22px] text-fg-secondary">{t("description")}</p>
        <Button type="button" className="mt-5" onClick={() => reset()}>
          <RotateCw aria-hidden className="size-4" strokeWidth={2} />
          {t("retry")}
        </Button>
      </div>
    </div>
  );
}
