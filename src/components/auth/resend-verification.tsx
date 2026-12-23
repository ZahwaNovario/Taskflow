"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { resendVerificationAction } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";

import { FormError, FormSuccess } from "./form-parts";

function ResendButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" block disabled={pending}>
      <RefreshCw aria-hidden className="size-4" strokeWidth={2} />
      {pending ? pendingLabel : label}
    </Button>
  );
}

export function ResendVerification({ email, locale, next }: { email: string; locale: string; next: string }) {
  const t = useTranslations("auth.checkEmail");
  const te = useTranslations("auth.errors");
  const [state, formAction] = useActionState(resendVerificationAction, initialAuthState);

  return (
    <form action={formAction} className="flex flex-col gap-2.5">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />
      {state.error ? <FormError message={te(state.error)} /> : null}
      {state.ok ? <FormSuccess message={t("resent", { email })} /> : null}
      <ResendButton label={t("resend")} pendingLabel={t("resending")} />
    </form>
  );
}
