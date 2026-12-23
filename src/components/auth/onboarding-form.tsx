"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, FolderKanban } from "lucide-react";

import { createWorkspaceAction } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";

import { FormError, FormField, SubmitButton } from "./form-parts";

export function OnboardingForm({ locale, defaultName }: { locale: string; defaultName: string }) {
  const t = useTranslations("onboarding");
  const te = useTranslations("auth.errors");
  const [state, formAction] = useActionState(createWorkspaceAction, initialAuthState);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />

      {state.error ? <FormError message={te(state.error)} /> : null}

      <FormField
        id="name"
        name="name"
        label={t("label")}
        placeholder={t("placeholder")}
        defaultValue={state.values?.name ?? defaultName}
        icon={FolderKanban}
        maxLength={80}
        hint={t("helper")}
        autoComplete="organization"
        required
      />

      <SubmitButton pendingLabel={t("submitting")}>
        {t("submit")}
        <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
      </SubmitButton>
    </form>
  );
}
