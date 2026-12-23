import { z } from "zod";

const emailField = z.string().trim().toLowerCase().pipe(z.email());

/** Collapse whitespace and drop control characters so names stay single-line (safe for UI and email subjects). */
export function cleanDisplayText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/\s+/g, " ").trim();
}

export const localeSchema = z.enum(["en", "id"]);

export const emailSchema = emailField;

export const displayNameSchema = z.string().transform(cleanDisplayText).pipe(z.string().min(1).max(80));

export const signInSchema = z.object({
  email: emailField,
  password: z.string().min(1).max(72),
});

export const signUpSchema = z.object({
  displayName: displayNameSchema,
  email: emailField,
  password: z.string().min(8).max(72),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8).max(72),
});

export const workspaceNameSchema = z.string().transform(cleanDisplayText).pipe(z.string().min(1).max(80));
