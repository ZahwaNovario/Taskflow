"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";

import { FormError } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { acceptInvitationAction } from "@/lib/members/actions";
import { initialMemberActionState } from "@/lib/members/form-state";

function AcceptSubmit({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" block disabled={pending}>
      {pending ? pendingLabel : label}
      <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
    </Button>
  );
}

export function AcceptInvitationForm({
  locale,
  token,
  label,
  pendingLabel,
}: {
  locale: string;
  token: string;
  label: string;
  pendingLabel: string;
}) {
  const te = useTranslations("members.errors");
  const [state, formAction] = useActionState(acceptInvitationAction, initialMemberActionState);

  return (
    <form action={formAction} className="flex flex-col gap-2.5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      {state.error ? <FormError message={te(state.error)} /> : null}
      <AcceptSubmit label={label} pendingLabel={pendingLabel} />
    </form>
  );
}
