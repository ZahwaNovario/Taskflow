import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { AuthFrame } from "@/components/auth/auth-frame";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getSessionContext } from "@/lib/auth/context";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth.reset" });
  return { title: t("metaTitle") };
}

export default async function ResetPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  // A recovery link opens a short-lived session through /auth/confirm first.
  const ctx = await getSessionContext();
  if (!ctx) redirect(`/${locale}/forgot-password`);

  const t = await getTranslations("auth.reset");

  return (
    <AuthFrame>
      <div className="rounded-[20px] border border-line bg-paper-50 p-6 shadow-card md:p-8">
        <p className="tf-kicker text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {t("title")}
        </h1>
        <p className="mt-2 text-[15px] leading-6 text-fg-secondary">{t("sub")}</p>
        <div className="mt-6">
          <ResetPasswordForm locale={locale} />
        </div>
      </div>
    </AuthFrame>
  );
}
