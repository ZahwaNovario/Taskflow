import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { LogOut, SlidersHorizontal } from "lucide-react";

import { LanguageSwitcher } from "@/components/language-switcher";
import { RealtimeSync } from "@/components/realtime-sync";
import { TodaySync } from "@/components/today-sync";
import { Link } from "@/i18n/navigation";
import { signOutAction } from "@/lib/auth/actions";
import { NAV_HREF, WORKSPACE_NAV, mobileNav, teamNav, type NavKey, type Role } from "@/lib/nav";
import { initialsOf } from "@/lib/names";
import { getTodayInfo } from "@/lib/today";
import { cn } from "@/lib/utils";

import { NAV_ICON } from "./nav-icons";

type AppShellProps = {
  /** Who is viewing. Trash is only rendered for the owner (docs/permissions.md). */
  role?: Role;
  /** Which nav item is the current page. */
  active?: NavKey | null;
  /** When present (signed in with a workspace) the shell also syncs tasks over Realtime. */
  workspace?: { id: string; name: string; memberCount: number } | null;
  user?: { name: string } | null;
  children: ReactNode;
};

/**
 * Responsive app shell from the Editorial Desk design (docs/design/responsive-i18n-permissions.md):
 * - mobile (<768px): top bar with language + settings + sign out, bottom navigation
 * - tablet (768–1279px): 72px icon rail (Tailwind md → xl)
 * - desktop (≥1280px): 244px sidebar with workspace block, labels, language switch and user
 */
export async function AppShell({
  role = "owner",
  active = null,
  workspace = null,
  user = null,
  children,
}: AppShellProps) {
  const [t, tc, ts, tr, locale, todayInfo] = await Promise.all([
    getTranslations("nav"),
    getTranslations("common"),
    getTranslations("shell"),
    getTranslations("roles"),
    getLocale(),
    getTodayInfo(),
  ]);

  const brandMark = (
    <span
      aria-hidden
      className="tf-display grid size-7 shrink-0 place-items-center rounded-[9px] bg-accent-strong text-[18px] leading-none text-white"
    >
      T
    </span>
  );

  function sidebarLink(key: NavKey) {
    const Icon = NAV_ICON[key];
    const on = active === key;
    return (
      <Link
        key={key}
        href={NAV_HREF[key]}
        aria-current={on ? "page" : undefined}
        aria-label={t(key)}
        title={t(key)}
        className={cn(
          "tf-focusable group flex items-center rounded-[10px] text-[14px] leading-5 font-medium no-underline transition-colors",
          "h-11 w-11 justify-center md:mx-auto xl:mx-0 xl:h-[38px] xl:w-full xl:justify-start xl:gap-2.5 xl:px-2.5",
          on
            ? "bg-paper-50 text-ink-900"
            : "text-ink-300 hover:bg-nav-hover hover:text-paper-50",
        )}
      >
        <Icon
          aria-hidden
          className={cn(
            "size-[18px] shrink-0",
            on ? "text-persimmon-600" : "text-ink-400 group-hover:text-paper-50",
          )}
          strokeWidth={1.8}
        />
        <span className="hidden xl:inline">{t(key)}</span>
      </Link>
    );
  }

  const secondGroupLabel = role === "owner" ? t("manage") : t("team");

  const signOutForm = (className?: string) => (
    <form action={signOutAction} className={className}>
      <input type="hidden" name="locale" value={locale} />
      <button
        type="submit"
        title={t("signOut")}
        aria-label={t("signOut")}
        className="tf-focusable grid size-9 cursor-pointer place-items-center rounded-[10px] text-ink-400 hover:bg-nav-hover hover:text-paper-50"
      >
        <LogOut aria-hidden className="size-[17px]" strokeWidth={1.9} />
      </button>
    </form>
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-canvas text-fg">
      <TodaySync today={todayInfo.today} hasCookie={todayInfo.hasCookie} />
      {workspace ? <RealtimeSync workspaceId={workspace.id} /> : null}
      <a
        href="#main"
        className="tf-focusable sr-only z-50 rounded-md bg-ink-950 px-3 py-2 text-[13px] font-semibold text-paper-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t("skipToContent")}
      </a>

      {/* Sidebar (desktop ≥1280px) / rail (tablet 768–1279px) */}
      <aside
        aria-label={t("primary")}
        className="hidden h-full shrink-0 flex-col items-center bg-nav px-3 pt-5 pb-3.5 text-ink-300 md:flex md:w-[72px] xl:w-[244px] xl:items-stretch"
      >
        <div className="flex w-full items-center justify-center xl:justify-start xl:px-1.5">
          <Link
            href="/"
            aria-label={ts("brandHome")}
            className="tf-focusable flex items-center gap-2.5 rounded-[10px]"
          >
            {brandMark}
            <span className="tf-display hidden text-[22px] leading-none text-paper-50 xl:inline">
              {tc("appName")}
            </span>
          </Link>
        </div>

        {workspace ? (
          <div className="mt-[18px] hidden w-full rounded-xl border border-paper-50/10 bg-paper-50/[0.055] px-3 pt-2.5 pb-3 xl:block">
            <div className="tf-kicker text-[10px] text-ink-400">{t("workspace")}</div>
            <div className="tf-display mt-0.5 truncate text-[19px] leading-6 tracking-[-0.012em] text-paper-50">
              {workspace.name}
            </div>
            <div className="mt-0.5 font-mono text-[10.5px] leading-[14px] tracking-[0.03em] text-ink-400">
              {ts("workspaceMeta", { count: workspace.memberCount })}
            </div>
          </div>
        ) : null}

        <div className="mt-[18px] flex w-full flex-col items-center gap-1 xl:items-stretch xl:gap-0.5">
          <div className="tf-kicker hidden px-2.5 pb-[7px] text-ink-400 xl:block">
            {t("workspace")}
          </div>
          {WORKSPACE_NAV.map(sidebarLink)}
        </div>

        <div className="mt-[18px] flex w-full flex-col items-center gap-1 xl:items-stretch xl:gap-0.5">
          <div className="tf-kicker hidden px-2.5 pb-[7px] text-ink-400 xl:block">
            {secondGroupLabel}
          </div>
          {teamNav(role).map(sidebarLink)}
        </div>

        <div className="mt-auto flex w-full flex-col items-center gap-3 xl:items-stretch">
          <div className="hidden items-center justify-between px-1 xl:flex">
            <span className="tf-kicker text-[10px] text-ink-400">{tc("language")}</span>
            <LanguageSwitcher variant="sidebar" />
          </div>
          <LanguageSwitcher variant="rail" className="xl:hidden" />

          {user ? (
            <>
              <div className="hidden items-center gap-2.5 border-t border-paper-50/10 px-1.5 pt-3 xl:flex">
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-persimmon-600 text-[9.5px] leading-none font-semibold tracking-[0.03em] text-white"
                >
                  {initialsOf(user.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] leading-[18px] font-medium text-paper-50">
                    {user.name}
                  </div>
                  <div className="tf-kicker text-[10px] leading-[14px] text-ink-400">{tr(role)}</div>
                </div>
                {signOutForm("shrink-0")}
              </div>
              <div className="flex flex-col items-center gap-1 xl:hidden">
                <span
                  title={user.name}
                  aria-label={ts("signedInAs", { name: user.name })}
                  className="grid size-7 place-items-center rounded-full bg-persimmon-600 text-[10px] leading-none font-semibold text-white"
                >
                  {initialsOf(user.name)}
                </span>
                {signOutForm()}
              </div>
            </>
          ) : null}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar (<768px) */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 px-4 md:hidden">
          <Link
            href="/"
            aria-label={ts("brandHome")}
            className="tf-focusable flex min-w-0 items-center gap-2.5 rounded-[10px]"
          >
            {brandMark}
            <span className="tf-display truncate text-[18px] leading-[22px] tracking-[-0.012em]">
              {workspace?.name ?? tc("appName")}
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <LanguageSwitcher variant="pill" />
            <Link
              href="/settings"
              aria-label={t("settings")}
              title={t("settings")}
              className={cn(
                "tf-focusable grid size-9 place-items-center rounded-[10px] border border-line bg-white",
                active === "settings" ? "text-persimmon-700" : "text-ink-700",
              )}
            >
              <SlidersHorizontal aria-hidden className="size-[18px]" strokeWidth={1.9} />
            </Link>
            {user ? (
              <form action={signOutAction}>
                <input type="hidden" name="locale" value={locale} />
                <button
                  type="submit"
                  title={t("signOut")}
                  aria-label={t("signOut")}
                  className="tf-focusable grid size-9 cursor-pointer place-items-center rounded-[10px] border border-line bg-white text-ink-700"
                >
                  <LogOut aria-hidden className="size-[17px]" strokeWidth={1.9} />
                </button>
              </form>
            ) : null}
          </div>
        </header>

        <main id="main" className="min-h-0 flex-1 overflow-y-auto">
          {children}
        </main>

        {/* Mobile bottom navigation (<768px) */}
        <nav
          aria-label={t("primary")}
          className="flex h-[72px] shrink-0 items-start justify-around border-t border-paper-200 bg-paper-50 px-2 pt-2 md:hidden"
        >
          {mobileNav(role).map((key) => {
            const Icon = NAV_ICON[key];
            const on = active === key;
            return (
              <Link
                key={key}
                href={NAV_HREF[key]}
                aria-current={on ? "page" : undefined}
                aria-label={t(key)}
                className={cn(
                  "tf-focusable flex max-w-[88px] min-w-0 flex-1 flex-col items-center gap-1 rounded-xl pt-1 text-[10px] leading-[14px] font-medium whitespace-nowrap no-underline",
                  on ? "font-semibold text-ink-900" : "text-ink-500",
                )}
              >
                <span
                  className={cn(
                    "grid h-[26px] w-[42px] place-items-center rounded-full",
                    on && "bg-persimmon-100 text-persimmon-700",
                  )}
                >
                  <Icon aria-hidden className="size-[19px]" strokeWidth={1.9} />
                </span>
                <span>{t(key)}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
