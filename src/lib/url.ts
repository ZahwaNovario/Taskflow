import "server-only";

import { headers } from "next/headers";

import { resolveOrigin } from "@/lib/origin";

/** Canonical public origin (NEXT_PUBLIC_APP_URL) or a safe local fallback for generated links. */
export async function getOrigin(): Promise<string> {
  const headerList = await headers();
  return resolveOrigin({
    appUrl: process.env.NEXT_PUBLIC_APP_URL,
    forwardedHost: headerList.get("x-forwarded-host"),
    host: headerList.get("host"),
    forwardedProto: headerList.get("x-forwarded-proto"),
  });
}
