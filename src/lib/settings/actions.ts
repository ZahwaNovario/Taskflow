"use server";

import { revalidatePath } from "next/cache";

import { getSessionContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";
import { displayNameSchema, workspaceNameSchema } from "@/lib/validation/auth";

import type { SettingsActionState } from "@/lib/members/form-state";

/** Owner-only: rename the workspace (RPC update_workspace enforces the same rule in the database). */
export async function updateWorkspaceNameAction(_prev: SettingsActionState, formData: FormData): Promise<SettingsActionState> {
  const raw = String(formData.get("name") ?? "");

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired", value: raw };
  if (!ctx.workspace) return { error: "generic", value: raw };
  if (ctx.workspace.role !== "owner") return { error: "forbidden", value: raw };

  const parsed = workspaceNameSchema.safeParse(raw);
  if (!parsed.success) return { error: "invalid_name", value: raw };

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_workspace", {
    p_workspace_id: ctx.workspace.id,
    p_name: parsed.data,
  });
  if (error) {
    const message = error.message ?? "";
    const code = message.includes("FORBIDDEN")
      ? "forbidden"
      : message.includes("INVALID_INPUT")
        ? "invalid_name"
        : message.includes("UNAUTHENTICATED")
          ? "session_expired"
          : "generic";
    return { error: code, value: raw };
  }

  revalidatePath("/", "layout");
  return { ok: true, value: parsed.data };
}

/** Any signed-in user: update their own display name (locale stays as chosen). */
export async function updateProfileAction(_prev: SettingsActionState, formData: FormData): Promise<SettingsActionState> {
  const raw = String(formData.get("displayName") ?? "");

  const ctx = await getSessionContext();
  if (!ctx) return { error: "session_expired", value: raw };
  const parsed = displayNameSchema.safeParse(raw);
  if (!parsed.success) return { error: "invalid_display_name", value: raw };
  const name = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_my_profile", {
    p_display_name: name,
    p_locale: ctx.profile.locale,
  });
  if (error) {
    return { error: error.message?.includes("UNAUTHENTICATED") ? "session_expired" : "generic", value: raw };
  }

  revalidatePath("/", "layout");
  return { ok: true, value: name };
}
