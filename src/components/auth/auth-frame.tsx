import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

import { LanguageSwitcher } from "@/components/language-switcher";
import { Link } from "@/i18n/navigation";

/**
 * Editorial Desk frame for auth screens (D01–D05):
 * - split: dark brand panel on the left (≥1024px) + form card on the right
 * - center: single centered card (check-email, onboarding)
 */
export async function AuthFrame({
  variant = "split",
  footNote,
  children,
}: {
  variant?: "split" | "center";
  footNote?: string;
  children: ReactNode;
}) {
  const t = await getTranslations("brand");
  const tc = await getTranslations("common");

  const mark = (
    <span
      aria-hidden
      className="tf-display grid size-8 shrink-0 place-items-center rounded-[10px] bg-persimmon-600 text-[20px] leading-none text-white"
    >
      T
    </span>
  );

  if (variant === "center") {
    return (
      <div className="relative flex min-h-dvh flex-col items-center bg-canvas px-4 py-5 md:px-6">
        <div className="flex w-full max-w-[1120px] items-center justify-between">
          <Link href="/login" aria-label={tc("appName")} className="tf-focusable flex items-center gap-2.5 rounded-[10px]">
            {mark}
            <span className="tf-display text-[22px] leading-none">{tc("appName")}</span>
          </Link>
          <LanguageSwitcher variant="pill" />
        </div>

        <main className="flex w-full flex-1 items-center justify-center py-8 md:py-10">
          <div className="w-full max-w-[480px]">{children}</div>
        </main>

        {footNote ? (
          <p className="pb-1 text-center font-mono text-[10px] leading-4 tracking-[0.08em] text-muted uppercase">
            {footNote}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh bg-canvas">
      <aside className="relative hidden w-[600px] shrink-0 flex-col overflow-hidden bg-ink-950 px-12 pt-11 pb-10 text-paper-50 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "linear-gradient(to right, rgba(250,247,241,0.045) 1px, transparent 1px)",
            backgroundSize: "60px 100%",
          }}
        />

        <div className="relative flex items-center gap-2.5">
          {mark}
          <span className="tf-display text-[22px] leading-none text-paper-50">{tc("appName")}</span>
        </div>

        <div
          aria-hidden
          className="absolute top-12 right-12 grid size-[92px] rotate-[9deg] place-items-center rounded-full border border-paper-50/20 text-center font-mono text-[9px] leading-[13px] tracking-[0.12em] whitespace-pre-line text-ink-300 uppercase"
        >
          {t("stamp")}
        </div>

        <div className="relative mt-20 max-w-[480px]">
          <p className="tf-kicker text-persimmon-400">{t("kicker")}</p>
          <p className="tf-display mt-4 text-[56px] leading-[0.95] tracking-[-0.028em] text-paper-50 xl:text-[64px]">
            {t("heroA")}
            <em className="text-persimmon-400">{t("heroEm")}</em>
          </p>
          <p className="mt-5 max-w-[420px] text-[16px] leading-[26px] text-ink-300">{t("lede")}</p>
        </div>

        <div className="relative mt-auto flex items-center justify-between gap-4 border-t border-paper-50/15 pt-4 font-mono text-[10.5px] leading-4 tracking-[0.08em] text-ink-400 uppercase">
          <span>{t("footLeft")}</span>
          <span>{t("footRight")}</span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col px-4 py-5 md:px-8 md:py-7">
        <div className="flex items-center justify-between gap-3">
          <Link href="/login" aria-label={tc("appName")} className="tf-focusable flex items-center gap-2.5 rounded-[10px] lg:hidden">
            {mark}
            <span className="tf-display text-[22px] leading-none">{tc("appName")}</span>
          </Link>
          <span className="hidden lg:block" />
          <LanguageSwitcher variant="pill" />
        </div>

        <main className="flex flex-1 items-center justify-center py-6 md:py-8">
          <div className="w-full max-w-[440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
