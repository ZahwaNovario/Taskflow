import { createBrowserClient } from "@supabase/ssr";

let browserClient: ReturnType<typeof createBrowserClient> | undefined;

/**
 * Singleton Supabase client for browser-only features (Realtime Postgres Changes).
 * Auth cookies set by @supabase/ssr are readable by JS (httpOnly: false), so the browser client
 * picks up the signed-in session and supabase-js passes the access token to the Realtime socket.
 */
export function getBrowserClient() {
  if (!browserClient) {
    browserClient = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookieOptions: {
          path: "/",
          sameSite: "lax",
          httpOnly: false,
          secure: process.env.NODE_ENV === "production",
        },
      },
    );
  }
  return browserClient;
}
