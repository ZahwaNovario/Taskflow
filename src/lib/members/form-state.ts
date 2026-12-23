export type MemberActionState = {
  ok?: boolean;
  error?: string | null;
  mode?: "email" | "dev";
  inviteUrl?: string;
  email?: string;
};

export const initialMemberActionState: MemberActionState = {};

export type SettingsActionState = {
  ok?: boolean;
  error?: string | null;
  value?: string;
};

export const initialSettingsActionState: SettingsActionState = {};
