import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle, ArrowRight, Clock, Mail, UserPlus, Users } from "lucide-react";

import { AuthFrame } from "@/components/auth/auth-frame";
import { AcceptInvitationForm } from "@/components/invite/accept-invitation-form";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { signOutAction } from "@/lib/auth/actions";
import { getSessionContext } from "@/lib/auth/context";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "invite" });
  return { title: t("kicker") };
}

type Preview = {
  workspace_name: string;
  email: string;
  inviter_name: string;
  status: string;
  expires_at: string;
};

type InviteState = "invalid" | "expired" | "closed" | "anon" | "mismatch" | "ready" | "already";

const CARD = "rounded-[20px] border border-line bg-paper-50 p-6 shadow-card md:p-8";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const activeLocale = locale === "id" ? "id" : "en";
  const t = await getTranslations("invite");

  // get_invitation_preview is callable by anon + authenticated and never returns the token hash.
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invitation_preview", { p_token: token });
  const rows = (data ?? []) as Preview[];
  const preview = !error && rows.length > 0 ? rows[0] : null;

  const ctx = await getSessionContext();
  const invitePath = `/${locale}/invite/${token}`;

  let state: InviteState;
  if (!preview) state = "invalid";
  else if (preview.status === "expired") state = "expired";
  else if (preview.status !== "pending") state = "closed";
  else if (!ctx) state = "anon";
  else if (ctx.user.email.toLowerCase() !== preview.email.toLowerCase()) state = "mismatch";
  else if (ctx.workspace) state = "already";
  else state = "ready";

  const expiresLabel = preview ? formatDate(preview.expires_at, activeLocale) : "";
  const footNote =
    preview && (state === "anon" || state === "mismatch" || state === "ready" || state === "already")
      ? t("foot", { email: preview.email, date: expiresLabel })
      : undefined;

  const crest = (letter: string) => (
    <span
      aria-hidden
      className="tf-display grid size-14 place-items-center rounded-2xl bg-persimmon-600 text-[26px] leading-none font-semibold text-white"
    >
      {letter}
    </span>
  );

  const detailRow = (Icon: typeof Mail, label: string, value: string) => (
    <div className="flex items-center gap-2.5 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5">
      <Icon aria-hidden className="size-4 shrink-0 text-ink-500" strokeWidth={1.9} />
      <span className="tf-kicker text-[10px]">{label}</span>
      <span className="ml-auto truncate text-[13px] leading-[18px] font-medium text-ink-900">{value}</span>
    </div>
  );

  let card: React.ReactNode;

  if (state === "invalid" || state === "closed" || state === "expired") {
    const title =
      state === "invalid" ? t("invalidTitle") : state === "expired" ? t("expiredTitle") : t("closedTitle");
    const body = state === "invalid" ? t("invalidBody") : state === "expired" ? t("expiredBody") : t("closedBody");
    card = (
      <div className={CARD}>
        <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-red-100 text-red-700">
          <AlertTriangle className="size-6" strokeWidth={1.8} />
        </span>
        <p className="tf-kicker mt-5 text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {title}
        </h1>
        <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">{body}</p>
        <div className="mt-6">
          <Button asChild variant="primary" size="lg" block>
            <Link href="/login">
              {t("backToSignIn")}
              <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
            </Link>
          </Button>
        </div>
      </div>
    );
  } else if (state === "anon" && preview) {
    card = (
      <div className={CARD}>
        {crest(preview.workspace_name.slice(0, 1).toUpperCase())}
        <p className="tf-kicker mt-4 text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {t("title", { workspace: preview.workspace_name })}
        </h1>
        <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">
          {t("body", { inviter: preview.inviter_name, email: preview.email, workspace: preview.workspace_name })}
        </p>
        <div className="mt-4 flex flex-col gap-2">
          {detailRow(Mail, t("emailLabel"), preview.email)}
          {detailRow(Clock, t("expiresLabel"), t("expires", { date: expiresLabel }))}
        </div>
        <div className="mt-5 flex flex-col gap-2.5">
          <Button asChild size="lg" block>
            <Link href={{ pathname: "/login", query: { next: invitePath } }}>
              {t("signInToAccept")}
              <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg" block>
            <Link href={{ pathname: "/signup", query: { next: invitePath, email: preview.email } }}>
              {t("createAccount")}
            </Link>
          </Button>
        </div>
        <p className="mt-5 flex items-start gap-2 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5 text-[12.5px] leading-[18px] text-ink-600">
          <Users aria-hidden className="mt-0.5 size-[15px] shrink-0 text-ink-500" strokeWidth={1.9} />
          <span>{t("note")}</span>
        </p>
      </div>
    );
  } else if (state === "mismatch" && preview && ctx) {
    card = (
      <div className={CARD}>
        <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">
          <Mail className="size-6" strokeWidth={1.8} />
        </span>
        <p className="tf-kicker mt-5 text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {t("wrongTitle")}
        </h1>
        <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">
          {t("wrongBody", { user: ctx.user.email, email: preview.email })}
        </p>
        <form action={signOutAction} className="mt-6">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="redirect" value={invitePath} />
          <Button type="submit" size="lg" block>
            {t("switchAccount")}
            <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
          </Button>
        </form>
      </div>
    );
  } else if (state === "already" && preview) {
    card = (
      <div className={CARD}>
        <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent-text">
          <Users className="size-6" strokeWidth={1.8} />
        </span>
        <p className="tf-kicker mt-5 text-accent-text">{t("kicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {t("alreadyTitle")}
        </h1>
        <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">
          {t("alreadyBody", { email: preview.email })}
        </p>
        <div className="mt-6">
          <Button asChild size="lg" block>
            <Link href="/board">
              {t("goToBoard")}
              <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
            </Link>
          </Button>
        </div>
      </div>
    );
  } else if (preview && ctx) {
    // ready
    card = (
      <div className={CARD}>
        {crest(preview.workspace_name.slice(0, 1).toUpperCase())}
        <p className="tf-kicker mt-4 text-accent-text">{t("readyKicker")}</p>
        <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.018em] md:text-[32px] md:leading-[36px]">
          {t("readyTitle", { workspace: preview.workspace_name })}
        </h1>
        <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">
          {t("readyBody", { email: ctx.user.email, workspace: preview.workspace_name })}
        </p>
        <div className="mt-4 flex flex-col gap-2">
          {detailRow(UserPlus, t("inviterLabel"), preview.inviter_name)}
          {detailRow(Clock, t("expiresLabel"), t("expires", { date: expiresLabel }))}
        </div>
        <div className="mt-5 flex flex-col gap-2.5">
          <AcceptInvitationForm
            locale={locale}
            token={token}
            label={t("accept", { workspace: preview.workspace_name })}
            pendingLabel={t("accepting")}
          />
          <form action={signOutAction}>
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" variant="secondary" size="lg" block>
              {t("notNow")}
            </Button>
          </form>
        </div>
        <p className="mt-5 flex items-start gap-2 rounded-xl border border-paper-200 bg-paper-150 px-3 py-2.5 text-[12.5px] leading-[18px] text-ink-600">
          <Users aria-hidden className="mt-0.5 size-[15px] shrink-0 text-ink-500" strokeWidth={1.9} />
          <span>{t("note")}</span>
        </p>
      </div>
    );
  } else {
    card = null;
  }

  return (
    <AuthFrame variant="center" footNote={footNote}>
      {card}
    </AuthFrame>
  );
}
