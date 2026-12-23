export type AuthFormValues = {
  email?: string;
  displayName?: string;
  name?: string;
};

export type AuthFormState = {
  error: string | null;
  ok?: boolean;
  /** Echoed back so inputs keep their values after a failed submit (React resets forms after actions). */
  values?: AuthFormValues;
};

export const initialAuthState: AuthFormState = { error: null };
