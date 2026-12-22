import { useTranslations } from "next-intl";
import { ArrowLeft, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-5 py-12 text-center">
      <div className="flex max-w-[440px] flex-col items-center">
        <span
          aria-hidden
          className="grid size-16 place-items-center rounded-[18px] bg-accent-soft text-accent-text"
        >
          <SearchX className="size-7" strokeWidth={1.7} />
        </span>
        <p className="tf-kicker mt-5 text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[32px] leading-[37px] md:text-[36px] md:leading-[41px]">
          {t("title")}
        </h1>
        <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">{t("body")}</p>
        <Button asChild variant="secondary" className="mt-5">
          <Link href="/">
            <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
            {t("back")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
