"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { signInAction } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";

import { FormError, FormField, SubmitButton } from "./form-parts";

export function LoginForm({ locale, next }: { locale: string; next: string }) {
  const t = useTranslations("auth.login");
  const te = useTranslations("auth.errors");
  const [state, formAction] = useActionState(signInAction, initialAuthState);

  return (
    <form action={formAction} className="flex flex-col gap-3.5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />

      {state.error ? <FormError message={te(state.error)} /> : null}

      <FormField
        id="email"
        name="email"
        type="email"
        label={t("email")}
        placeholder={t("emailPlaceholder")}
        icon={Mail}
        autoComplete="email"
        inputMode="email"
        defaultValue={state.values?.email ?? ""}
        required
      />
      <FormField
        id="password"
        name="password"
        type="password"
        label={t("password")}
        placeholder={t("passwordPlaceholder")}
        icon={Lock}
        autoComplete="current-password"
        required
      />

      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-[13px] leading-5 font-semibold text-accent-text hover:underline">
          {t("forgot")}
        </Link>
      </div>

      <SubmitButton pendingLabel={t("submitting")}>
        {t("submit")}
        <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
      </SubmitButton>

      <p className="flex items-start gap-2 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5 text-[12.5px] leading-[18px] text-ink-600">
        <ShieldCheck aria-hidden className="mt-0.5 size-[15px] shrink-0 text-ink-500" strokeWidth={1.9} />
        <span>{t("privateNote")}</span>
      </p>

      <p className="mt-1 text-center text-[13px] leading-5 text-fg-secondary">
        {t("noAccount")}{" "}
        <Link
          href={next.endsWith("/board") ? "/signup" : `/signup?next=${encodeURIComponent(next)}`}
          className="font-semibold text-ink-900 hover:underline"
        >
          {t("createAccount")}
        </Link>
      </p>
    </form>
  );
}
