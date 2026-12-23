"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FolderKanban, Globe, Lock, User } from "lucide-react";

import { FormError, FormSuccess } from "@/components/auth/form-parts";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { updateProfileAction, updateWorkspaceNameAction } from "@/lib/settings/actions";
import { cn } from "@/lib/utils";

type Props = {
  locale: "en" | "id";
  role: "owner" | "member";
  workspaceName: string;
  memberCount: number;
  displayName: string;
  email: string;
  ownerName: string;
  todayLabel: string;
};

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

const INPUT_SHELL =
  "flex h-10 items-center gap-2 rounded-[10px] border bg-white px-3 shadow-[0_1px_2px_rgba(27,26,23,0.03)] focus-within:border-cobalt-500 focus-within:shadow-[var(--focus-ring)]";
const CARD = "rounded-2xl border border-line bg-white p-5 shadow-card md:p-[22px]";
const TILE = "grid size-10 shrink-0 place-items-center rounded-[10px]";

export function SettingsClient({
  locale,
  role,
  workspaceName,
  memberCount,
  displayName,
  email,
  ownerName,
  todayLabel,
}: Props) {
  const t = useTranslations("settings");
  const te = useTranslations("settings.errors");
  const tr = useTranslations("roles");
  const router = useRouter();
  const isOwner = role === "owner";

  // Workspace name form
  const [name, setName] = useState(workspaceName);
  const [nameErr, setNameErr] = useState<string | null>(null);
  const [nameOk, setNameOk] = useState<string | null>(null);
  const [namePending, setNamePending] = useState(false);

  // Profile form
  const [profileName, setProfileName] = useState(displayName);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [profileOk, setProfileOk] = useState<string | null>(null);
  const [profilePending, setProfilePending] = useState(false);

  async function handleWorkspace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNamePending(true);
    setNameErr(null);
    setNameOk(null);
    const formData = new FormData();
    formData.set("locale", locale);
    formData.set("name", name);
    try {
      const result = await updateWorkspaceNameAction({}, formData);
      if (result.error) {
        setNameErr(result.error);
        return;
      }
      const saved = result.value ?? name.trim();
      setName(saved);
      setNameOk(t("nameSaved", { name: saved }));
      router.refresh();
    } catch {
      setNameErr("generic");
    } finally {
      setNamePending(false);
    }
  }

  async function handleProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfilePending(true);
    setProfileErr(null);
    setProfileOk(null);
    const formData = new FormData();
    formData.set("displayName", profileName);
    try {
      const result = await updateProfileAction({}, formData);
      if (result.error) {
        setProfileErr(result.error);
        return;
      }
      setProfileName(result.value ?? profileName.trim());
      setProfileOk(t("profileSaved"));
      router.refresh();
    } catch {
      setProfileErr("generic");
    } finally {
      setProfilePending(false);
    }
  }

  return (
    <div className="px-4 pt-6 pb-10 md:px-6 md:pt-5 xl:px-8 xl:pt-6">
      <p className="tf-kicker text-accent-text">
        {isOwner ? t("kickerOwner", { workspace: workspaceName }) : t("kickerMember", { workspace: workspaceName })}
      </p>
      <h1 className="tf-display mt-2 text-[30px] leading-[34px] tracking-[-0.022em] md:text-[32px] md:leading-[36px] xl:text-[36px] xl:leading-[40px]">
        {isOwner ? t("titleOwner") : t("titleMember")}
      </h1>
      <p className="mt-2 max-w-[560px] text-[14px] leading-[21px] text-fg-secondary">
        {isOwner ? t("subOwner") : t("subMember")}
      </p>

      <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-[18px]">
        <div className="flex min-w-0 flex-col gap-4">
          {isOwner ? (
            <section className={CARD}>
              <div className="flex items-start gap-3">
                <span aria-hidden className={cn(TILE, "bg-accent-soft text-accent-text")}>
                  <FolderKanban className="size-[19px]" strokeWidth={1.8} />
                </span>
                <div>
                  <h2 className="text-[15px] leading-[21px] font-semibold text-ink-900">{t("workspace")}</h2>
                  <p className="mt-0.5 text-[13px] leading-[19px] text-fg-secondary">{t("workspaceDesc")}</p>
                </div>
              </div>

              <form onSubmit={handleWorkspace} className="mt-4 flex flex-col gap-3" noValidate>
                {nameErr ? <FormError message={te(nameErr)} /> : null}
                {nameOk ? <FormSuccess message={nameOk} /> : null}
                <div className="flex flex-wrap items-end gap-2.5">
                  <div className="min-w-[220px] flex-1">
                    <label htmlFor="settings-ws-name" className="flex items-center justify-between gap-2 text-[13px] leading-[18px] font-medium text-ink-700">
                      <span>{t("workspaceName")}</span>
                      <span className="text-[12px] font-normal text-muted">{t("workspaceChars")}</span>
                    </label>
                    <div className={cn(INPUT_SHELL, "mt-1.5", nameErr ? "border-red-600" : "border-line")}>
                      <input
                        id="settings-ws-name"
                        name="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        maxLength={80}
                        autoComplete="organization"
                        className="h-full w-full min-w-0 bg-transparent text-[15px] leading-[22px] text-ink-900 outline-none"
                        required
                      />
                    </div>
                  </div>
                  <Button type="submit" disabled={namePending}>
                    {namePending ? t("saving") : t("saveName")}
                  </Button>
                </div>
                <p className="text-[12px] leading-4 text-muted">{t("ownerOnlyRename")}</p>
              </form>
            </section>
          ) : null}

          <section className={CARD}>
            <div className="flex items-start gap-3">
              <span aria-hidden className={cn(TILE, "bg-cobalt-100 text-cobalt-700")}>
                <User className="size-[19px]" strokeWidth={1.8} />
              </span>
              <div>
                <h2 className="text-[15px] leading-[21px] font-semibold text-ink-900">{t("profile")}</h2>
                <p className="mt-0.5 text-[13px] leading-[19px] text-fg-secondary">{t("profileDesc")}</p>
              </div>
            </div>

            <form onSubmit={handleProfile} className="mt-4 flex flex-col gap-3" noValidate>
              {profileErr ? <FormError message={te(profileErr)} /> : null}
              {profileOk ? <FormSuccess message={profileOk} /> : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="settings-display-name" className="text-[13px] leading-[18px] font-medium text-ink-700">
                    {t("displayName")}
                  </label>
                  <div className={cn(INPUT_SHELL, profileErr ? "border-red-600" : "border-line")}>
                    <input
                      id="settings-display-name"
                      name="displayName"
                      value={profileName}
                      onChange={(event) => setProfileName(event.target.value)}
                      maxLength={80}
                      autoComplete="name"
                      className="h-full w-full min-w-0 bg-transparent text-[15px] leading-[22px] text-ink-900 outline-none"
                      required
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] leading-[18px] font-medium text-ink-700">{t("email")}</span>
                  <div className="flex h-10 items-center gap-2 rounded-[10px] border border-line bg-paper-150 px-3 text-[14px] leading-5 text-ink-700">
                    <span className="truncate">{email}</span>
                    <Lock aria-hidden className="ml-auto size-3.5 shrink-0 text-ink-500" strokeWidth={2} />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[12px] leading-4 text-muted">{t("emailNote")}</p>
                <Button type="submit" variant={isOwner ? "secondary" : "primary"} disabled={profilePending}>
                  {profilePending ? t("saving") : t("saveProfile")}
                </Button>
              </div>
            </form>
          </section>

          <section className={CARD}>
            <div className="flex items-start gap-3">
              <span aria-hidden className={cn(TILE, "bg-green-100 text-green-700")}>
                <Globe className="size-[19px]" strokeWidth={1.8} />
              </span>
              <div>
                <h2 className="text-[15px] leading-[21px] font-semibold text-ink-900">{t("language")}</h2>
                <p className="mt-0.5 text-[13px] leading-[19px] text-fg-secondary">
                  {isOwner ? t("languageDesc") : t("languageDescMember")}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <LanguageSwitcher variant="full" />
              <span className="text-[12px] leading-4 text-muted">{t("languageHelp")}</span>
            </div>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <span className="tf-kicker text-[10px]">{t("preview")}</span>
              <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-subtle px-2 font-mono text-[10px] leading-none font-semibold tracking-[0.04em] text-ink-600 uppercase">
                <span aria-hidden className="size-1.5 rounded-full bg-ink-400" />
                {t("badgeTodo")}
              </span>
              <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-cobalt-100 px-2 font-mono text-[10px] leading-none font-semibold tracking-[0.04em] text-cobalt-700 uppercase">
                <span aria-hidden className="size-1.5 rounded-full bg-cobalt-500" />
                {t("badgeProgress")}
              </span>
              <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-green-100 px-2 font-mono text-[10px] leading-none font-semibold tracking-[0.04em] text-green-700 uppercase">
                <span aria-hidden className="size-1.5 rounded-full bg-green-600" />
                {t("badgeDone")}
              </span>
              <span className="text-[13px] leading-[18px] text-muted">· {todayLabel}</span>
            </div>
          </section>

          {!isOwner ? (
            <section className={CARD}>
              <div className="flex items-start gap-3">
                <span aria-hidden className={cn(TILE, "bg-paper-150 text-ink-600")}>
                  <FolderKanban className="size-[19px]" strokeWidth={1.8} />
                </span>
                <div>
                  <h2 className="text-[15px] leading-[21px] font-semibold text-ink-900">{t("workspace")}</h2>
                  <p className="mt-0.5 text-[13px] leading-[19px] text-fg-secondary">{t("workspaceLockedDesc")}</p>
                </div>
              </div>
              <div className="mt-4 flex h-10 max-w-[420px] items-center gap-2 rounded-[10px] border border-paper-200 bg-paper-150 px-3 text-[14px] font-medium text-ink-700">
                <span className="truncate">{workspaceName}</span>
                <Lock aria-hidden className="ml-auto size-3.5 shrink-0 text-ink-500" strokeWidth={2} />
              </div>
              <p className="mt-2 text-[12px] leading-4 text-muted">{t("renameHelp", { name: ownerName })}</p>
            </section>
          ) : null}
        </div>

        <aside className="hidden flex-col gap-4 xl:flex">
          <div className="rounded-2xl bg-ink-950 p-5 text-paper-50">
            <p className="tf-kicker text-[10px] text-ink-400">{t("yourRole")}</p>
            <p className="tf-display mt-1.5 text-[26px] leading-[31px] text-paper-50">{tr(role)}</p>
            <p className="mt-2 text-[13px] leading-5 text-ink-300">
              {isOwner ? t("roleOwnerDesc", { workspace: workspaceName }) : t("roleMemberDesc")}
            </p>
            <dl className="mt-3 flex flex-col">
              <div className="border-t border-paper-50/10 py-2.5">
                <dt className="tf-kicker text-[10px] text-ink-400">{t("workspace")}</dt>
                <dd className="mt-0.5 text-[13px] leading-[19px] font-medium text-paper-50">{workspaceName}</dd>
              </div>
              <div className="border-t border-paper-50/10 py-2.5">
                <dt className="tf-kicker text-[10px] text-ink-400">{t("members")}</dt>
                <dd className="mt-0.5 text-[13px] leading-[19px] font-medium text-paper-50">
                  {isOwner ? t("membersOwnerValue", { count: memberCount }) : t("membersValue", { count: memberCount })}
                </dd>
              </div>
              <div className="border-t border-paper-50/10 py-2.5">
                <dt className="tf-kicker text-[10px] text-ink-400">{t("signedInAs")}</dt>
                <dd className="mt-0.5 text-[13px] leading-[19px] font-medium break-all text-paper-50">{email}</dd>
              </div>
            </dl>
          </div>

          {!isOwner ? (
            <div className="rounded-2xl border border-paper-200 bg-paper-50 p-4.5">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-persimmon-600 text-[12px] leading-none font-semibold text-white"
                >
                  {initials(ownerName)}
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] leading-5 font-semibold text-ink-900">{ownerName}</p>
                  <p className="tf-kicker mt-0.5 text-[10px]">{t("workspaceOwner")}</p>
                </div>
              </div>
              <p className="mt-3 text-[13px] leading-5 text-fg-secondary">{t("ownerCardNote", { name: ownerName })}</p>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
