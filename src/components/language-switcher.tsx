"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { syncLocaleAction } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

type Variant = "sidebar" | "rail" | "pill" | "full";

/**
 * Language switcher (docs/design/screens.md §6.8).
 * - sidebar: EN | ID segmented control on the dark desktop sidebar
 * - rail: single toggle button for the 72px tablet rail
 * - pill: light segmented pill for the mobile top bar and auth screens
 * Switching replaces the locale segment; next-intl stores NEXT_LOCALE in a cookie and
 * signed-in users also get profiles.locale updated through a Server Action.
 */
export function LanguageSwitcher({
  variant = "sidebar",
  className,
}: {
  variant?: Variant;
  className?: string;
}) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();

  function switchTo(next: AppLocale) {
    if (next === locale) return;
    router.replace(pathname, { locale: next });
    void syncLocaleAction(next).catch(() => undefined);
  }

  const other: AppLocale = locale === "en" ? "id" : "en";

  if (variant === "rail") {
    const label = `${t("switchLanguage")}: ${t(`languages.${other}`)}`;
    return (
      <button
        type="button"
        onClick={() => switchTo(other)}
        title={label}
        aria-label={label}
        className={cn(
          "tf-focusable flex h-11 w-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[10px] text-ink-300 hover:bg-nav-hover hover:text-paper-50",
          className,
        )}
      >
        <Globe aria-hidden className="size-[18px]" strokeWidth={1.8} />
        <span className="font-mono text-[9px] leading-none font-semibold tracking-[0.08em]">
          {locale.toUpperCase()}
        </span>
      </button>
    );
  }

  const dark = variant === "sidebar";

  return (
    <div
      role="group"
      aria-label={t("language")}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-[10px] p-[3px]",
        dark
          ? "bg-ink-900"
          : variant === "full"
            ? "bg-paper-200"
            : "rounded-full border border-line bg-paper-50",
        className,
      )}
    >
      {routing.locales.map((code) => {
        const active = code === locale;
        const label = t(`languages.${code}`);
        return (
          <button
            key={code}
            type="button"
            lang={code}
            onClick={() => switchTo(code)}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={cn(
              "tf-focusable inline-flex h-[26px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-mono text-[11px] leading-none font-semibold tracking-[0.05em] whitespace-nowrap",
              variant === "pill" && "h-7 rounded-full",
              variant === "full" && "h-[30px] rounded-lg px-3 font-sans text-[13px] font-medium tracking-normal",
              dark
                ? active
                  ? "bg-paper-50 text-ink-900"
                  : "text-ink-300 hover:text-paper-50"
                : variant === "full"
                  ? active
                    ? "bg-white font-semibold text-ink-900 shadow-[0_1px_2px_rgba(27,26,23,0.12)]"
                    : "text-ink-600 hover:text-ink-900"
                  : active
                    ? "bg-ink-900 text-paper-50"
                    : "text-ink-500 hover:text-ink-900",
            )}
          >
            {variant === "pill" && code === "en" ? (
              <Globe aria-hidden className="size-[13px]" strokeWidth={1.9} />
            ) : null}
            {variant === "full" ? label : code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
