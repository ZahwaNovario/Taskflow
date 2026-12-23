import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WifiOff } from "lucide-react";

import { RetryButton } from "@/components/retry-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "offline" });
  return { title: t("title") };
}

/**
 * Quiet offline page cached by public/sw.js. No task data is cached anywhere.
 */
export default async function OfflinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("offline");

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-12 text-center">
      <div className="flex max-w-[440px] flex-col items-center">
        <span
          aria-hidden
          className="grid size-16 place-items-center rounded-[18px] bg-accent-soft text-accent-text"
        >
          <WifiOff className="size-7" strokeWidth={1.7} />
        </span>
        <p className="tf-kicker mt-5 text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[32px] leading-[37px] md:text-[36px] md:leading-[41px]">
          {t("title")}
        </h1>
        <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">{t("body")}</p>
        <div className="mt-5">
          <RetryButton label={t("retry")} />
        </div>
      </div>
    </div>
  );
}
