"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Lock } from "lucide-react";

import { resetPasswordAction } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";

import { FormError, FormField, SubmitButton } from "./form-parts";

export function ResetPasswordForm({ locale }: { locale: string }) {
  const t = useTranslations("auth.reset");
  const te = useTranslations("auth.errors");
  const [state, formAction] = useActionState(resetPasswordAction, initialAuthState);

  return (
    <form action={formAction} className="flex flex-col gap-3.5" noValidate>
      <input type="hidden" name="locale" value={locale} />

      {state.error ? <FormError message={te(state.error)} /> : null}

      <FormField
        id="password"
        name="password"
        type="password"
        label={t("password")}
        placeholder={t("passwordPlaceholder")}
        icon={Lock}
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
        hint={t("passwordHelp")}
        required
      />

      <SubmitButton pendingLabel={t("submitting")}>{t("submit")}</SubmitButton>
    </form>
  );
}
