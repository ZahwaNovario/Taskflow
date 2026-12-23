import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Check, Users } from "lucide-react";

import { AuthFrame } from "@/components/auth/auth-frame";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { signOutAction } from "@/lib/auth/actions";
import { getSessionContext } from "@/lib/auth/context";
import { loginHref } from "@/lib/auth/next-path";
import { initialsOf } from "@/lib/names";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "onboarding" });
  return { title: t("metaTitle") };
}

export default async function OnboardingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await getSessionContext();
  if (!ctx) redirect(loginHref(locale, `/${locale}/onboarding`));
  if (ctx.workspace) redirect(`/${locale}/board`);

  const t = await getTranslations("onboarding");
  const tn = await getTranslations("nav");

  return (
    <AuthFrame variant="center" footNote={t("foot")}>
      <div className="rounded-[20px] border border-line bg-paper-50 p-6 shadow-card md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] leading-4 font-medium tracking-[0.08em] text-muted uppercase">
              <span className="grid size-5 place-items-center rounded-full bg-persimmon-600 text-white">
                <Check aria-hidden className="size-3" strokeWidth={2.6} />
              </span>
              {t("stepOne")}
            </span>
            <span aria-hidden className="h-px w-5 bg-paper-400" />
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] leading-4 font-medium tracking-[0.08em] text-ink-900 uppercase">
              <span className="grid size-5 place-items-center rounded-full bg-persimmon-600 text-[10px] font-semibold text-white">
                2
              </span>
              {t("stepTwo")}
            </span>
          </div>
          <span className="tf-kicker text-[10px]">{t("stepOf")}</span>
        </div>

        <p className="tf-kicker mt-6 text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {t("title")}
        </h1>
        <p className="mt-2 text-[15px] leading-6 text-fg-secondary">{t("sub")}</p>

        <div className="mt-6">
          <OnboardingForm locale={locale} defaultName="" />
        </div>

        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5">
          <span
            aria-hidden
            className="grid size-6 shrink-0 place-items-center rounded-full bg-persimmon-600 text-[9.5px] leading-none font-semibold text-white"
          >
            {initialsOf(ctx.profile.displayName)}
          </span>
          <span className="min-w-0 flex-1 text-[12.5px] leading-[18px] text-ink-600">
            <b className="font-semibold text-ink-900">{ctx.profile.displayName}</b> · {t("ownerNote")}
          </span>
          <span className="tf-kicker hidden max-w-[180px] truncate text-[10px] sm:block">{ctx.user.email}</span>
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5 text-[12.5px] leading-[18px] text-ink-600">
          <Users aria-hidden className="mt-0.5 size-[15px] shrink-0 text-ink-500" strokeWidth={1.9} />
          <span>{t("next")}</span>
        </p>

        <form action={signOutAction} className="mt-4 text-center">
          <input type="hidden" name="locale" value={locale} />
          <button
            type="submit"
            className="tf-focusable cursor-pointer rounded-md text-[13px] leading-5 font-semibold text-accent-text hover:underline"
          >
            {tn("signOut")}
          </button>
        </form>
      </div>
    </AuthFrame>
  );
}
