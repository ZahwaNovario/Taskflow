"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, Mail, Send } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { requestPasswordResetAction } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";

import { FormError, FormField, FormSuccess, SubmitButton } from "./form-parts";

export function ForgotPasswordForm({ locale }: { locale: string }) {
  const t = useTranslations("auth.forgot");
  const te = useTranslations("auth.errors");
  const [state, formAction] = useActionState(requestPasswordResetAction, initialAuthState);

  return (
    <form action={formAction} className="flex flex-col gap-3.5" noValidate>
      <input type="hidden" name="locale" value={locale} />

      {state.error ? <FormError message={te(state.error)} /> : null}
      {state.ok ? <FormSuccess message={t("sent")} /> : null}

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

      <SubmitButton pendingLabel={t("submitting")}>
        {t("submit")}
        <Send aria-hidden className="size-4" strokeWidth={2} />
      </SubmitButton>

      <p className="mt-1 text-center text-[13px] leading-5">
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-ink-900 hover:underline">
          <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
          {t("back")}
        </Link>
      </p>
    </form>
  );
}
