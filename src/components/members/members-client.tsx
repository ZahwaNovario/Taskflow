"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Check,
  Copy,
  Eye,
  KeyRound,
  Lock,
  Mail,
  MoreHorizontal,
  RefreshCw,
  Send,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { FormError, FormField, FormSuccess } from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import {
  inviteMemberAction,
  removeMemberAction,
  resendInvitationAction,
  revokeInvitationAction,
} from "@/lib/members/actions";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import { cn } from "@/lib/utils";

export type MemberRow = {
  userId: string;
  displayName: string;
  role: "owner" | "member";
  email: string | null;
  isYou: boolean;
};

export type InvitationRow = {
  id: string;
  email: string;
  status: "pending" | "expired";
  invitedByName: string;
  invitedLabel: string;
  expiresLabel: string;
};

type Props = {
  locale: "en" | "id";
  workspaceName: string;
  role: "owner" | "member";
  members: MemberRow[];
  invitations: InvitationRow[];
};

type Notice = { tone: "ok" | "error"; text: string };
type DevLink = { url: string; email: string };

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

function Overlay({
  children,
  onClose,
  labelledBy,
  role = "dialog",
}: {
  children: React.ReactNode;
  onClose: () => void;
  labelledBy: string;
  role?: "dialog" | "alertdialog";
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-[500px] overflow-y-auto rounded-[20px] border border-white/60 bg-paper-50 p-5 shadow-raised outline-none md:p-7"
      >
        {children}
      </div>
    </div>
  );
}

function InviteDialog({
  locale,
  workspaceName,
  onClose,
  onDone,
}: {
  locale: "en" | "id";
  workspaceName: string;
  onClose: () => void;
  onDone: (result: { notice?: Notice; devLink?: DevLink }) => void;
}) {
  const t = useTranslations("members");
  const te = useTranslations("members.errors");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const result = await inviteMemberAction({}, formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.mode === "dev" && result.inviteUrl) {
        onDone({ devLink: { url: result.inviteUrl, email: result.email ?? "" } });
      } else {
        onDone({ notice: { tone: "ok", text: t("noticeInvited", { email: result.email ?? "" }) } });
      }
    } catch {
      setError("generic");
    } finally {
      setPending(false);
    }
  }

  return (
    <Overlay onClose={onClose} labelledBy="invite-dialog-title">
      <div className="flex items-start justify-between gap-4">
        <span
          aria-hidden
          className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent-text"
        >
          <Mail className="size-5" strokeWidth={1.9} />
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          title={t("close")}
          className="tf-focusable grid size-9 cursor-pointer place-items-center rounded-[10px] text-ink-600 hover:bg-paper-200 hover:text-ink-900"
        >
          <X aria-hidden className="size-[18px]" strokeWidth={1.9} />
        </button>
      </div>
      <p className="tf-kicker mt-4">{t("inviteKicker")}</p>
      <h2 id="invite-dialog-title" className="tf-display mt-1.5 text-[26px] leading-[31px] tracking-[-0.015em]">
        {t("inviteTitle")}
      </h2>
      <p className="mt-2 text-[14px] leading-[22px] text-fg-secondary">
        {t("inviteBody", { workspace: workspaceName })}
      </p>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5" noValidate>
        <input type="hidden" name="locale" value={locale} />
        {error ? <FormError message={te(error, { workspace: workspaceName })} /> : null}

        <FormField
          id="invite-email"
          name="email"
          type="email"
          label={t("emailLabel")}
          placeholder={t("emailPlaceholder")}
          icon={Mail}
          hint={t("emailHelper")}
          autoComplete="off"
          inputMode="email"
          autoFocus
          required
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] leading-[18px] font-medium text-ink-700">{t("roleLabel")}</span>
          <div className="flex h-10 items-center gap-2 rounded-[10px] border border-paper-200 bg-paper-150 px-3 text-[14px] font-medium text-ink-700">
            <span className="inline-flex h-[22px] items-center gap-1 rounded-full bg-accent-soft px-2 font-mono text-[10px] leading-none font-semibold tracking-[0.05em] text-accent-text uppercase">
              {t("roleMember")}
            </span>
            <span className="truncate font-normal text-ink-600">{t("roleLocked")}</span>
            <Lock aria-hidden className="ml-auto size-3.5 shrink-0 text-ink-500" strokeWidth={2} />
          </div>
          <p className="text-[12px] leading-4 text-muted">{t("roleHelp")}</p>
        </div>

        <div className="mt-1 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={pending}>
            <Send aria-hidden className="size-4" strokeWidth={2} />
            {pending ? t("sending") : t("send")}
          </Button>
        </div>
      </form>
    </Overlay>
  );
}

function RemoveDialog({
  member,
  workspaceName,
  onClose,
  onDone,
}: {
  member: MemberRow;
  workspaceName: string;
  onClose: () => void;
  onDone: (result: { notice?: Notice }) => void;
}) {
  const t = useTranslations("members");
  const te = useTranslations("members.errors");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    setError(null);
    const formData = new FormData();
    formData.set("userId", member.userId);
    try {
      const result = await removeMemberAction({}, formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      onDone({ notice: { tone: "ok", text: t("noticeRemoved", { name: member.displayName, workspace: workspaceName }) } });
    } catch {
      setError("generic");
    } finally {
      setPending(false);
    }
  }

  return (
    <Overlay onClose={onClose} labelledBy="remove-dialog-title" role="alertdialog">
      <span
        aria-hidden
        className="grid size-11 place-items-center rounded-xl bg-red-100 text-red-700"
      >
        <AlertTriangle className="size-5" strokeWidth={1.9} />
      </span>
      <p className="tf-kicker mt-3.5">{t("confirmRemoveKicker")}</p>
      <h2 id="remove-dialog-title" className="tf-display mt-1.5 text-[24px] leading-[29px] tracking-[-0.015em]">
        {t("confirmRemoveTitle", { name: member.displayName, workspace: workspaceName })}
      </h2>
      <p className="mt-2 text-[14px] leading-[22px] text-fg-secondary">
        {t("confirmRemoveBody", { name: member.displayName, workspace: workspaceName })}
      </p>
      {error ? (
        <div className="mt-4">
          <FormError message={te(error, { workspace: workspaceName })} />
        </div>
      ) : null}
      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
          {t("cancel")}
        </Button>
        <Button type="button" variant="danger" onClick={handleConfirm} disabled={pending}>
          <UserMinus aria-hidden className="size-4" strokeWidth={2} />
          {pending ? t("removing") : t("confirmRemoveBtn")}
        </Button>
      </div>
    </Overlay>
  );
}

function DevLinkDialog({
  link,
  onClose,
}: {
  link: DevLink;
  onClose: () => void;
}) {
  const t = useTranslations("members");
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      setFailed(true);
    }
  }

  return (
    <Overlay onClose={onClose} labelledBy="devlink-title">
      <div className="flex items-start justify-between gap-3">
        <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent-text">
          <Mail className="size-5" strokeWidth={1.9} />
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          title={t("close")}
          className="tf-focusable grid size-9 cursor-pointer place-items-center rounded-[10px] text-ink-600 hover:bg-paper-200 hover:text-ink-900"
        >
          <X aria-hidden className="size-[18px]" strokeWidth={1.9} />
        </button>
      </div>
      <p className="tf-kicker mt-4">{t("inviteKicker")}</p>
      <h2 id="devlink-title" className="tf-display mt-1.5 text-[24px] leading-[29px] tracking-[-0.015em]">
        {t("noticeInvited", { email: link.email })}
      </h2>
      <p className="mt-3 text-[13px] leading-[18px] font-medium text-ink-700">{t("devLinkLabel")}</p>
      <p className="mt-1.5 rounded-xl border border-line bg-white px-3 py-2.5 font-mono text-[11.5px] leading-[17px] break-all text-ink-700">
        {link.url}
      </p>
      {failed ? <p className="mt-2 text-[12px] leading-4 text-red-700">{t("copyFailed")}</p> : null}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button type="button" variant="secondary" onClick={copy}>
          {copied ? <Check aria-hidden className="size-4" strokeWidth={2} /> : <Copy aria-hidden className="size-4" strokeWidth={2} />}
          {copied ? t("copied") : t("copyLink")}
        </Button>
        <Button type="button" onClick={onClose}>
          {t("done")}
        </Button>
      </div>
    </Overlay>
  );
}

export function MembersClient({ locale, workspaceName, role, members, invitations }: Props) {
  const t = useTranslations("members");
  const te = useTranslations("members.errors");
  const router = useRouter();
  const isOwner = role === "owner";

  const [notice, setNotice] = useState<Notice | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<MemberRow | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<DevLink | null>(null);
  const [busyInvitation, setBusyInvitation] = useState<string | null>(null);

  const applyResult = useCallback(
    (result: { notice?: Notice; devLink?: DevLink }) => {
      if (result.notice) setNotice(result.notice);
      if (result.devLink) setDevLink(result.devLink);
      router.refresh();
    },
    [router],
  );

  async function handleResend(inv: InvitationRow) {
    setBusyInvitation(inv.id);
    setNotice(null);
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("invitationId", inv.id);
    formData.set("email", inv.email);
    try {
      const result = await resendInvitationAction({}, formData);
      if (result.error) {
        setNotice({ tone: "error", text: te(result.error, { workspace: workspaceName }) });
      } else if (result.mode === "dev" && result.inviteUrl) {
        applyResult({ devLink: { url: result.inviteUrl, email: result.email ?? inv.email } });
      } else {
        applyResult({ notice: { tone: "ok", text: t("noticeResent", { email: inv.email }) } });
      }
    } catch {
      setNotice({ tone: "error", text: te("generic") });
    } finally {
      setBusyInvitation(null);
    }
  }

  async function handleRevoke(inv: InvitationRow) {
    setBusyInvitation(inv.id);
    setNotice(null);
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("invitationId", inv.id);
    formData.set("email", inv.email);
    try {
      const result = await revokeInvitationAction({}, formData);
      if (result.error) {
        setNotice({ tone: "error", text: te(result.error, { workspace: workspaceName }) });
      } else {
        applyResult({ notice: { tone: "ok", text: t("noticeRevoked", { email: inv.email }) } });
      }
    } catch {
      setNotice({ tone: "error", text: te("generic") });
    } finally {
      setBusyInvitation(null);
    }
  }

  const roleCards = [
    {
      key: "owner",
      tone: "accent",
      Icon: KeyRound,
      title: t("roleOwner"),
      items: [t("roleOwner1"), t("roleOwner2"), t("roleOwner3"), t("roleOwner4")],
    },
    {
      key: "member",
      tone: "plain",
      Icon: Users,
      title: t("roleMember"),
      items: [t("roleMember1"), t("roleMember2"), t("roleMember3"), t("roleMember4")],
    },
  ];

  return (
    <div className="px-4 pt-6 pb-10 md:px-6 md:pt-5 xl:px-8 xl:pt-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="tf-kicker text-accent-text">{t("kicker", { workspace: workspaceName })}</p>
          <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.022em] md:text-[32px] md:leading-[36px] xl:text-[36px] xl:leading-[40px]">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-[560px] text-[14px] leading-[21px] text-fg-secondary">
            {isOwner
              ? t("subOwner", { count: members.length, workspace: workspaceName })
              : t("subMember", { count: members.length })}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5 pt-1">
          {isOwner ? (
            <Button type="button" onClick={() => setInviteOpen(true)}>
              <UserPlus aria-hidden className="size-4" strokeWidth={2} />
              {t("invite")}
            </Button>
          ) : (
            <span className="inline-flex h-[30px] items-center gap-1.5 rounded-full border border-line bg-paper-50 px-3 text-[12px] leading-[16px] font-semibold text-ink-700">
              <Eye aria-hidden className="size-3.5" strokeWidth={2} />
              {t("viewOnly")}
            </span>
          )}
        </div>
      </div>

      {notice ? (
        <div className="mt-4 max-w-[720px]">
          {notice.tone === "ok" ? <FormSuccess message={notice.text} /> : <FormError message={notice.text} />}
        </div>
      ) : null}

      {!isOwner ? (
        <p className="mt-4 flex max-w-[720px] items-start gap-2 rounded-xl border border-paper-200 bg-paper-50 px-3.5 py-3 text-[12.5px] leading-[18px] text-ink-600">
          <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-500" strokeWidth={1.9} />
          <span>{t("viewNote")}</span>
        </p>
      ) : null}

      {/* Members table */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] leading-5 font-semibold text-ink-900">{t("title")}</h2>
          <span className="tf-kicker text-[10.5px]">
            {isOwner ? t("countOwner", { count: members.length }) : t("countMember", { count: members.length })}
          </span>
        </div>
        {isOwner ? <span className="tf-kicker hidden text-[10.5px] md:inline">{t("ownersSeeEmails")}</span> : null}
      </div>

      <div className="mt-2.5 rounded-2xl border border-line bg-white shadow-card">
        <div
          className={cn(
            "hidden items-center gap-3 rounded-t-2xl border-b border-paper-200 bg-paper-50 px-4 py-2.5 font-mono text-[10px] leading-[14px] font-medium tracking-[0.09em] text-muted uppercase md:grid",
            isOwner ? "md:grid-cols-[minmax(0,1fr)_118px_minmax(120px,230px)_44px]" : "md:grid-cols-[minmax(0,1fr)_118px]",
          )}
        >
          <span>{t("colMember")}</span>
          <span>{t("colRole")}</span>
          {isOwner ? <span>{t("colEmail")}</span> : null}
          {isOwner ? <span aria-hidden /> : null}
        </div>

        {members.map((member) => {
          const isMemberOwner = member.role === "owner";
          return (
            <div
              key={member.userId}
              className={cn(
                "flex items-center gap-3 border-b border-paper-150 px-4 py-3 last:rounded-b-2xl last:border-b-0 md:grid md:gap-3",
                isOwner ? "md:grid-cols-[minmax(0,1fr)_118px_minmax(120px,230px)_44px]" : "md:grid-cols-[minmax(0,1fr)_118px]",
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span
                  aria-hidden
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full text-[12.5px] leading-none font-semibold tracking-[0.03em] text-white",
                    isMemberOwner ? "bg-persimmon-600" : "bg-ink-700",
                  )}
                >
                  {initials(member.displayName)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[14px] leading-5 font-semibold text-ink-900">{member.displayName}</span>
                    {member.isYou ? (
                      <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-accent-soft px-1.5 text-[10.5px] leading-none font-medium text-accent-text">
                        {t("you")}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 md:hidden">
                    <span
                      className={cn(
                        "inline-flex h-[20px] items-center gap-1 rounded-full px-1.5 font-mono text-[9.5px] leading-none font-semibold tracking-[0.05em] uppercase",
                        isMemberOwner ? "bg-accent-soft text-accent-text" : "bg-paper-200 text-ink-600",
                      )}
                    >
                      {isMemberOwner ? t("roleOwner") : t("roleMember")}
                    </span>
                    {isOwner && member.email ? (
                      <span className="truncate text-[12px] leading-4 text-muted">{member.email}</span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="hidden md:block">
                {isMemberOwner ? (
                  <span className="inline-flex h-[22px] items-center gap-1 rounded-full bg-accent-soft px-2 font-mono text-[10px] leading-none font-semibold tracking-[0.05em] text-accent-text uppercase">
                    <KeyRound aria-hidden className="size-3" strokeWidth={2.2} />
                    {t("roleOwner")}
                  </span>
                ) : (
                  <span className="inline-flex h-[22px] items-center rounded-full bg-paper-200 px-2 font-mono text-[10px] leading-none font-semibold tracking-[0.05em] text-ink-600 uppercase">
                    {t("roleMember")}
                  </span>
                )}
              </div>

              {isOwner ? (
                <div className="hidden truncate text-[13.5px] leading-5 text-ink-600 md:block">
                  {member.email ?? "—"}
                </div>
              ) : null}

              {isOwner ? (
                <div className="hidden justify-end md:flex md:relative">
                  {isMemberOwner ? (
                    <span
                      title={t("ownerLocked")}
                      aria-label={t("ownerLocked")}
                      className="grid size-8 place-items-center text-ink-300"
                    >
                      <Lock aria-hidden className="size-4" strokeWidth={2} />
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setMenuFor(menuFor === member.userId ? null : member.userId)}
                        aria-haspopup="menu"
                        aria-expanded={menuFor === member.userId}
                        aria-label={t("rowActions")}
                        title={t("rowActions")}
                        className="tf-focusable grid size-8 cursor-pointer place-items-center rounded-lg text-ink-600 hover:bg-paper-200 hover:text-ink-900"
                      >
                        <MoreHorizontal aria-hidden className="size-[18px]" strokeWidth={2} />
                      </button>
                      {menuFor === member.userId ? (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} aria-hidden />
                          <div
                            role="menu"
                            className="absolute top-9 right-0 z-20 w-[230px] rounded-xl border border-line bg-white p-1.5 shadow-pop"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMenuFor(null);
                                setRemoveTarget(member);
                              }}
                              className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] leading-[18px] font-medium text-red-700 hover:bg-red-100"
                            >
                              <UserMinus aria-hidden className="size-4" strokeWidth={1.9} />
                              {t("remove")}
                            </button>
                          </div>
                        </>
                      ) : null}
                    </>
                  )}
                </div>
              ) : null}

              {isOwner && !isMemberOwner ? (
                <div className="relative flex shrink-0 md:hidden">
                  <button
                    type="button"
                    onClick={() => setMenuFor(menuFor === member.userId ? null : member.userId)}
                    aria-haspopup="menu"
                    aria-expanded={menuFor === member.userId}
                    aria-label={t("rowActions")}
                    title={t("rowActions")}
                    className="tf-focusable grid size-9 cursor-pointer place-items-center rounded-[10px] border border-line bg-white text-ink-600 hover:bg-paper-200"
                  >
                    <MoreHorizontal aria-hidden className="size-[18px]" strokeWidth={2} />
                  </button>
                  {menuFor === member.userId ? (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} aria-hidden />
                      <div
                        role="menu"
                        className="absolute top-10 right-0 z-20 w-[230px] rounded-xl border border-line bg-white p-1.5 shadow-pop"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuFor(null);
                            setRemoveTarget(member);
                          }}
                          className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] leading-[18px] font-medium text-red-700 hover:bg-red-100"
                        >
                          <UserMinus aria-hidden className="size-4" strokeWidth={1.9} />
                          {t("remove")}
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Pending invitations (owner only) */}
      {isOwner ? (
        <>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] leading-5 font-semibold text-ink-900">{t("pending")}</h2>
              <span className="tf-kicker text-[10.5px]">· {invitations.length}</span>
            </div>
            <span className="tf-kicker hidden text-[10.5px] md:inline">{t("expiresNote")}</span>
          </div>

          {invitations.length === 0 ? (
            <div className="mt-2.5 rounded-2xl border border-dashed border-paper-400 bg-white/40 px-4 py-4 text-[13.5px] leading-5 text-muted">
              {t("noPending")}
            </div>
          ) : (
            <div className="mt-2.5 flex flex-col gap-2">
              {invitations.map((inv) => {
                const busy = busyInvitation === inv.id;
                return (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-paper-400 bg-white px-4 py-3"
                  >
                    <span
                      aria-hidden
                      className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-amber-100 text-amber-700"
                    >
                      <Mail className="size-[18px]" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-[180px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] leading-5 font-semibold break-all text-ink-900">{inv.email}</span>
                        {inv.status === "expired" ? (
                          <span className="inline-flex h-[20px] items-center rounded-full bg-paper-200 px-2 font-mono text-[9.5px] leading-none font-semibold tracking-[0.05em] text-ink-600 uppercase">
                            {t("statusExpired")}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-[12.5px] leading-[18px] text-muted">
                        {t("invitedMeta", { name: inv.invitedByName, date: inv.invitedLabel, expires: inv.expiresLabel })}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button type="button" variant="secondary" size="sm" onClick={() => handleResend(inv)} disabled={busy}>
                        <RefreshCw aria-hidden className="size-[15px]" strokeWidth={2} />
                        {t("resend")}
                      </Button>
                      {inv.status === "pending" ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => handleRevoke(inv)} disabled={busy}>
                          {t("revoke")}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {/* Role cards */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] leading-5 font-semibold text-ink-900">{t("rolesTitle")}</h2>
        {isOwner ? <span className="tf-kicker hidden text-[10.5px] md:inline">{t("rolesSource")}</span> : null}
      </div>
      <div className="mt-2.5 grid gap-3.5 md:grid-cols-2">
        {roleCards.map(({ key, tone, Icon, title, items }) => (
          <div key={key} className="rounded-[14px] border border-paper-200 bg-paper-50 p-4 md:p-[18px]">
            <div className="flex items-center gap-2 text-[14px] leading-5 font-semibold text-ink-900">
              <span
                aria-hidden
                className={cn(
                  "grid size-7 place-items-center rounded-lg",
                  tone === "accent" ? "bg-accent-soft text-accent-text" : "bg-paper-150 text-ink-600",
                )}
              >
                <Icon className="size-[15px]" strokeWidth={2} />
              </span>
              {title}
            </div>
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[13px] leading-[21px] text-ink-600">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {inviteOpen ? (
        <InviteDialog
          locale={locale}
          workspaceName={workspaceName}
          onClose={() => setInviteOpen(false)}
          onDone={(result) => {
            setInviteOpen(false);
            applyResult(result);
          }}
        />
      ) : null}

      {removeTarget ? (
        <RemoveDialog
          member={removeTarget}
          workspaceName={workspaceName}
          onClose={() => setRemoveTarget(null)}
          onDone={(result) => {
            setRemoveTarget(null);
            applyResult(result);
          }}
        />
      ) : null}

      {devLink ? <DevLinkDialog link={devLink} onClose={() => setDevLink(null)} /> : null}
    </div>
  );
}
