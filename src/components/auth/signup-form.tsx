"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Lock, Mail, User } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { signUpAction } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";

import { FormError, FormField, SubmitButton } from "./form-parts";

export function SignupForm({
  locale,
  next,
  defaultEmail = "",
}: {
  locale: string;
  next: string;
  defaultEmail?: string;
}) {
  const t = useTranslations("auth.signup");
  const te = useTranslations("auth.errors");
  const [state, formAction] = useActionState(signUpAction, initialAuthState);
  const invited = defaultEmail.length > 0;

  return (
    <form action={formAction} className="flex flex-col gap-3.5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />

      {state.error ? <FormError message={te(state.error)} /> : null}

      <FormField
        id="displayName"
        name="displayName"
        label={t("name")}
        placeholder={t("namePlaceholder")}
        icon={User}
        autoComplete="name"
        maxLength={80}
        defaultValue={state.values?.displayName ?? ""}
        required
      />
      <FormField
        id="email"
        name="email"
        type="email"
        label={t("email")}
        placeholder={t("emailPlaceholder")}
        icon={Mail}
        autoComplete="email"
        inputMode="email"
        defaultValue={state.values?.email ?? defaultEmail}
        required
      />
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

      <SubmitButton pendingLabel={t("submitting")}>
        {t("submit")}
        <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
      </SubmitButton>

      <p className="flex items-start gap-2 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5 text-[12.5px] leading-[18px] text-ink-600">
        <Mail aria-hidden className="mt-0.5 size-[15px] shrink-0 text-ink-500" strokeWidth={1.9} />
        <span>{t(invited ? "invitedNote" : "verifyNote")}</span>
      </p>

      <p className="mt-1 text-center text-[13px] leading-5 text-fg-secondary">
        {t("haveAccount")}{" "}
        <Link
          href={next.endsWith("/onboarding") ? "/login" : `/login?next=${encodeURIComponent(next)}`}
          className="font-semibold text-ink-900 hover:underline"
        >
          {t("signIn")}
        </Link>
      </p>
    </form>
  );
}
