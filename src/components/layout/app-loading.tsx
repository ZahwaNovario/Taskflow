import { getTranslations } from "next-intl/server";

/**
 * Instant route-transition fallback (Editorial Desk geometry) shown while a server-rendered
 * app page fetches session + workspace + task data. Decorative placeholders are hidden from
 * assistive tech; a localized status label announces loading.
 */
export default async function AppLoading() {
  const t = await getTranslations("common");
  const pulse = "motion-safe:animate-pulse";

  return (
    <div role="status" aria-live="polite" className="flex h-dvh w-full overflow-hidden bg-canvas text-fg">
      <span className="sr-only">{t("loading")}</span>

      {/* Sidebar (desktop ≥1280px) / rail (tablet 768–1279px) */}
      <aside
        aria-hidden
        className="hidden h-full shrink-0 flex-col items-center bg-nav px-3 pt-5 pb-3.5 md:flex md:w-[72px] xl:w-[244px] xl:items-stretch"
      >
        <div className="flex w-full items-center justify-center xl:justify-start xl:px-1.5">
          <div className={`size-7 shrink-0 rounded-[9px] bg-paper-50/15 ${pulse}`} />
          <div className={`ml-2.5 hidden h-5 w-24 rounded-md bg-paper-50/15 xl:block ${pulse}`} />
        </div>
        <div className={`mt-[18px] hidden h-[74px] w-full rounded-xl border border-paper-50/10 bg-paper-50/[0.055] xl:block ${pulse}`} />
        <div className="mt-[18px] flex w-full flex-col items-center gap-1 xl:items-stretch xl:gap-0.5">
          {[0, 1, 2].map((item) => (
            <div key={item} className={`h-11 w-11 rounded-[10px] bg-paper-50/10 md:mx-auto xl:mx-0 xl:h-[38px] xl:w-full ${pulse}`} />
          ))}
        </div>
        <div className="mt-[18px] flex w-full flex-col items-center gap-1 xl:items-stretch xl:gap-0.5">
          {[0, 1].map((item) => (
            <div key={item} className={`h-11 w-11 rounded-[10px] bg-paper-50/10 md:mx-auto xl:mx-0 xl:h-[38px] xl:w-full ${pulse}`} />
          ))}
        </div>
        <div className="mt-auto flex w-full flex-col items-center gap-3 xl:items-stretch">
          <div className={`hidden h-6 w-full rounded-md bg-paper-50/10 xl:block ${pulse}`} />
          <div className={`hidden h-10 w-full rounded-lg bg-paper-50/10 xl:block ${pulse}`} />
          <div className={`size-9 rounded-full bg-paper-50/10 xl:mx-auto ${pulse}`} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar (<768px) */}
        <header aria-hidden className="flex h-14 shrink-0 items-center justify-between gap-2 px-4 md:hidden">
          <div className="flex items-center gap-2.5">
            <div className={`size-7 rounded-[9px] bg-nav/15 ${pulse}`} />
            <div className={`h-4 w-28 rounded-md bg-ink-900/10 ${pulse}`} />
          </div>
          <div className="flex items-center gap-1">
            <div className={`h-9 w-20 rounded-full border border-line bg-white ${pulse}`} />
            <div className={`size-9 rounded-[10px] border border-line bg-white ${pulse}`} />
          </div>
        </header>

        <main aria-hidden className="min-h-0 flex-1 overflow-hidden px-4 py-5 md:px-7 xl:px-10">
          <div className={`h-8 w-44 rounded-lg bg-ink-900/10 ${pulse}`} />
          <div className={`mt-2 h-4 w-64 max-w-full rounded-md bg-ink-900/5 ${pulse}`} />

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className={`h-8 w-28 rounded-full border border-line bg-white ${pulse}`} />
            ))}
            <div className={`ml-auto h-9 w-44 max-w-full rounded-lg border border-line bg-white ${pulse}`} />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[0, 1, 2].map((column) => (
              <section key={column} className="min-w-0 rounded-2xl border border-paper-200 bg-paper-100/50 p-3">
                <div className="flex items-center justify-between px-1 pb-3">
                  <div className={`h-4 w-24 rounded-md bg-ink-900/10 ${pulse}`} />
                  <div className={`size-7 rounded-full bg-ink-900/5 ${pulse}`} />
                </div>
                <div className="flex flex-col gap-2.5">
                  {[0, 1, 2].map((card) => (
                    <div key={card} className={`rounded-xl border border-line bg-white p-3.5 ${pulse}`}>
                      <div className="h-4 w-4/5 rounded bg-ink-900/10" />
                      <div className="mt-2.5 h-3 w-full rounded bg-ink-900/5" />
                      <div className="mt-2 h-3 w-2/3 rounded bg-ink-900/5" />
                      <div className="mt-4 flex items-center justify-between">
                        <div className="h-5 w-16 rounded-full bg-ink-900/5" />
                        <div className="size-6 rounded-full bg-ink-900/10" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </main>

        {/* Mobile bottom navigation (<768px) */}
        <nav aria-hidden className="flex h-[72px] shrink-0 items-start justify-around border-t border-paper-200 bg-paper-50 px-2 pt-2 md:hidden">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className={`flex flex-1 flex-col items-center gap-1.5 ${pulse}`}>
              <div className="h-[26px] w-[42px] rounded-full bg-ink-900/5" />
              <div className="h-2.5 w-10 rounded bg-ink-900/5" />
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}
