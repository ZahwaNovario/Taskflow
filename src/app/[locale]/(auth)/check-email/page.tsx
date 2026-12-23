import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Info, Mail } from "lucide-react";

import { AuthFrame } from "@/components/auth/auth-frame";
import { ResendVerification } from "@/components/auth/resend-verification";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getSessionContext } from "@/lib/auth/context";
import { safeNextPath } from "@/lib/auth/next-path";
import { emailSchema } from "@/lib/validation/auth";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.checkEmail" });
  return { title: t("metaTitle") };
}

export default async function CheckEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await getSessionContext();
  if (ctx) redirect(ctx.workspace ? `/${locale}/board` : `/${locale}/onboarding`);

  const sp = await searchParams;
  const email = emailSchema.safeParse(sp.email ?? "");
  if (!email.success) redirect(`/${locale}/signup`);

  const next = safeNextPath(sp.next, locale, `/${locale}/onboarding`);
  const invited = next.includes("/invite/");
  const t = await getTranslations("auth.checkEmail");

  return (
    <AuthFrame variant="center" footNote={t("foot")}>
      <div className="rounded-[20px] border border-line bg-paper-50 p-6 shadow-card md:p-8">
        <span
          aria-hidden
          className="grid size-14 place-items-center rounded-2xl bg-persimmon-100 text-persimmon-700"
        >
          <Mail className="size-6" strokeWidth={1.8} />
        </span>
        <p className="tf-kicker mt-5 text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {t("title")}
        </h1>
        <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">
          {t(invited ? "bodyInvite" : "body", { email: email.data })}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <ResendVerification email={email.data} locale={locale} next={next} />
          <Button asChild variant="secondary" size="lg" block>
            <Link href="/signup">{t("differentEmail")}</Link>
          </Button>
        </div>

        <p className="mt-5 flex items-start gap-2 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5 text-[12.5px] leading-[18px] text-ink-600">
          <Info aria-hidden className="mt-0.5 size-[15px] shrink-0 text-ink-500" strokeWidth={1.9} />
          <span>{t("note")}</span>
        </p>
      </div>
    </AuthFrame>
  );
}
