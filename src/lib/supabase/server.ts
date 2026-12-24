import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Sessions live in cookies managed by @supabase/ssr; never trust getSession() alone —
 * callers must verify the session with auth.getClaims() (or auth.getUser()) for authorization
 * (see docs/architecture.md §5.1).
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      // httpOnly stays false because the browser client reads the session for Realtime (see ADR-21).
      cookieOptions: {
        path: "/",
        sameSite: "lax",
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
      },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component: cookies are read-only here.
            // The proxy refreshes the session on every request instead.
          }
        },
      },
    },
  );
}
