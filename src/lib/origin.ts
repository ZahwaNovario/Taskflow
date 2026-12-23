export type OriginInputs = {
  appUrl?: string | null;
  forwardedHost?: string | null;
  host?: string | null;
  forwardedProto?: string | null;
};

const HOST_RE = /^[a-z0-9.-]+(:\d{1,5})?$/i;

/**
 * Resolve the public origin for generated links (auth redirects, invitations).
 * A configured NEXT_PUBLIC_APP_URL is canonical and wins in production, so a spoofed
 * X-Forwarded-Host header can never redirect signup/reset/invite links to another host.
 * Forwarded headers are only a local-dev fallback when no app URL is configured.
 */
export function resolveOrigin({ appUrl, forwardedHost, host, forwardedProto }: OriginInputs): string {
  const configured = appUrl?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
    } catch {
      // Invalid configured URL: fall through to request headers.
    }
  }

  const hostname = (forwardedHost ?? host ?? "").trim();
  if (hostname && HOST_RE.test(hostname)) {
    const proto =
      forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : hostname.startsWith("localhost")
          ? "http"
          : "https";
    return `${proto}://${hostname}`;
  }

  return "http://localhost:3000";
}
