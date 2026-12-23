import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { AuthFrame } from "@/components/auth/auth-frame";
import { SignupForm } from "@/components/auth/signup-form";
import { getSessionContext } from "@/lib/auth/context";
import { safeNextPath } from "@/lib/auth/next-path";
import { emailSchema } from "@/lib/validation/auth";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.signup" });
  return { title: t("metaTitle") };
}

export default async function SignupPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; email?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await getSessionContext();
  if (ctx) redirect(ctx.workspace ? `/${locale}/board` : `/${locale}/onboarding`);

  const sp = await searchParams;
  const next = safeNextPath(sp.next, locale, `/${locale}/onboarding`);
  const emailParam = emailSchema.safeParse(sp.email ?? "");

  const t = await getTranslations("auth.signup");

  return (
    <AuthFrame>
      <div className="rounded-[20px] border border-line bg-paper-50 p-6 shadow-card md:p-8">
        <p className="tf-kicker text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {t("title")}
        </h1>
        <p className="mt-2 text-[15px] leading-6 text-fg-secondary">{t("sub")}</p>
        <div className="mt-6">
          <SignupForm locale={locale} next={next} defaultEmail={emailParam.success ? emailParam.data : ""} />
        </div>
      </div>
    </AuthFrame>
  );
}
