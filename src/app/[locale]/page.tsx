import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { getSessionContext } from "@/lib/auth/context";

/** `/` → login, onboarding or board depending on the session and workspace membership. */
export default async function IndexPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const ctx = await getSessionContext();
  if (!ctx) redirect(`/${locale}/login`);
  if (!ctx.workspace) redirect(`/${locale}/onboarding`);
  redirect(`/${locale}/board`);
}
