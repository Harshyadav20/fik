import "server-only";
import { SITE_NAME } from "./constants";

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** Sends through Resend's HTTP API. Failures are logged, never shown to the visitor. */
export async function sendPasswordReset(to: string, name: string, link: string) {
  if (!emailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      console.error("Password reset requested, but RESEND_API_KEY and EMAIL_FROM are not set. No email was sent.");
    } else {
      console.info(`[dev] Password reset link for ${to}: ${link}`);
    }
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to,
      subject: `Reset your ${SITE_NAME} password`,
      text: `Hello ${name},\n\nUse this link to choose a new password. It works once and expires in one hour.\n\n${link}\n\nIf you did not ask for this, you can ignore this email. Your password has not changed.\n\n${SITE_NAME}`,
    }),
    signal: AbortSignal.timeout(8000),
  }).catch((err) => {
    console.error("Password reset email failed:", err);
    return null;
  });
  if (res && !res.ok) console.error("Password reset email rejected:", res.status, await res.text());
}
