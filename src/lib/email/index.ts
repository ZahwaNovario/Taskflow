import "server-only";

export type InvitationEmailInput = {
  to: string;
  workspaceName: string;
  inviterName: string;
  url: string;
  expiresAt: Date;
};

export type EmailDelivery = { mode: "email" | "dev" };

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Single-line header-safe text for email subjects (no CR/LF/control characters). */
function headerText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/\s+/g, " ").trim();
}

function expiryLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

function textBody({ workspaceName, inviterName, url, expiresAt }: InvitationEmailInput): string {
  return [
    `Hi,`,
    ``,
    `${inviterName} invited you to join ${workspaceName} on Taskflow.`,
    ``,
    `Accept the invitation:`,
    url,
    ``,
    `This link works once and expires on ${expiryLabel(expiresAt)} (UTC).`,
    `If you weren't expecting this invitation, you can ignore this email.`,
    ``,
    `— Taskflow`,
  ].join("\n");
}

function htmlBody({ workspaceName, inviterName, url, expiresAt }: InvitationEmailInput): string {
  const safeUrl = esc(url);
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f5f1e8;font-family:Georgia,'Times New Roman',serif;color:#1b1a17;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f1e8;padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#faf7f1;border:1px solid #dcd4c5;border-radius:20px;padding:32px;">
          <tr><td style="padding-bottom:8px;">
            <span style="display:inline-block;width:32px;height:32px;line-height:32px;text-align:center;border-radius:9px;background:#c7441d;color:#ffffff;font-size:20px;font-weight:700;">T</span>
            <span style="font-size:22px;font-weight:700;color:#1b1a17;vertical-align:middle;margin-left:8px;">Taskflow</span>
          </td></tr>
          <tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:0.09em;text-transform:uppercase;color:#a53816;padding-top:18px;">You're invited</td></tr>
          <tr><td style="font-size:30px;line-height:34px;font-weight:700;color:#1b1a17;padding-top:8px;">Join ${esc(workspaceName)} on Taskflow.</td></tr>
          <tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px;color:#4a453c;padding-top:12px;">
            ${esc(inviterName)} invited <b style="color:#1b1a17;">${esc(workspaceName)}</b> teammates to join as a Member. Accept to see every task and start creating your own.
          </td></tr>
          <tr><td style="padding-top:22px;">
            <a href="${safeUrl}" style="display:inline-block;background:#c7441d;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;text-decoration:none;border-radius:12px;padding:12px 20px;">Accept invitation</a>
          </td></tr>
          <tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:20px;color:#4a453c;padding-top:18px;">
            Or paste this link into your browser:<br />
            <a href="${safeUrl}" style="color:#a53816;word-break:break-all;">${safeUrl}</a>
          </td></tr>
          <tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#6a6357;padding-top:16px;border-top:1px solid #e9e2d5;margin-top:16px;">
            This link works once and expires on ${esc(expiryLabel(expiresAt))} (UTC). If you weren't expecting this invitation, you can ignore this email.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

/**
 * Sends an invitation email.
 * - With RESEND_API_KEY + INVITE_EMAIL_FROM: sends through Resend's REST API.
 * - Without them in development: logs the invitation link to the server console and returns `mode: "dev"`
 *   so the UI can show the link (docs/architecture.md §5.3).
 * - Without them in production: throws EMAIL_NOT_CONFIGURED (the caller revokes the invitation).
 */
export async function sendInvitationEmail(input: InvitationEmailInput): Promise<EmailDelivery> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.INVITE_EMAIL_FROM;

  if (!apiKey || !from) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("EMAIL_NOT_CONFIGURED");
    }
    console.info(`[taskflow:dev-email] Invitation for ${input.to} (${input.workspaceName}): ${input.url}`);
    return { mode: "dev" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: `${headerText(input.inviterName)} invited you to ${headerText(input.workspaceName)} on Taskflow`,
      text: textBody(input),
      html: htmlBody(input),
    }),
  });

  if (!response.ok) {
    throw new Error(`EMAIL_SEND_FAILED:${response.status}`);
  }

  return { mode: "email" };
}
