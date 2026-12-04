import { Resend } from "resend";
import { getBaseUrl } from "@/lib/seo";
import { generateUnsubscribeUrl } from "@/lib/email-unsubscribe";
import { TRIAL_DURATION_DAYS } from "@/lib/constants/trial";
import { ADMIN_ALERT_TIME_ZONE } from "@/lib/constants/admin-alerts";
import {
  TWO_FACTOR_CODE_TTL_MINUTES,
  TWO_FACTOR_EMAIL_PURPOSE_COPY,
  type TwoFactorPurpose,
} from "@/lib/constants/two-factor";
import {
  sanitizeInviterName,
  REFERRAL_SIGNUPS_PER_REWARD,
  REFERRAL_SIGNUP_REWARD_MONTHS,
  REFERRAL_CONVERSION_REWARD_MONTHS,
} from "@/lib/constants/referral";
import { MASCOT_NAME } from "@/lib/constants/mascot";
import {
  EMAIL_FROM_ADDRESS,
  EMAIL_SENDER_NAME,
  EMAIL_SIGN_OFF,
  OTTO_REMINDS_YOU,
  SECURITY_EMAIL_FROM_ADDRESS,
  SECURITY_EMAIL_SIGN_OFF,
} from "@/lib/constants/email";

const UNSUB_PLACEHOLDER = "{{UNSUB_URL}}";

function unsubscribeFooterHtml(url: string): string {
  return `<tr>
              <td style="padding:8px 24px 24px 24px;text-align:center;">
                <p style="margin:0;font-size:11px;line-height:1.6;color:#94a3b8;">
                  You received this email because you have an OmniTrak account.
                  <a href="${url}" style="color:#94a3b8;text-decoration:underline;">Unsubscribe</a>
                </p>
              </td>
            </tr>`;
}

/**
 * App font stack for emails. Schibsted Grotesk is the OmniTrak UI/brand face;
 * clients that support web fonts (Apple Mail, iOS Mail) render it, while
 * Gmail/Outlook silently fall back to Arial. Keep the fallbacks so text is
 * identical to the old templates where the web font can't load.
 */
const EMAIL_FONT_STACK = "'Schibsted Grotesk', Arial, Helvetica, sans-serif";

/** Primary "money green" (--primary in globals.css) — used for the wordmark. */
const BRAND_GREEN = "#0B6E4F";

/** <head> markup that pulls in the Schibsted Grotesk web font. */
const FONT_LINK_HTML = `<link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700&display=swap" rel="stylesheet" />`;

/**
 * Email logo lockup: Otto's head (`public/icons/otto-192.png`) + the "OmniTrak"
 * wordmark set in the app font (Schibsted Grotesk). Mirrors the in-app
 * `<SiteLogo>` so emails match the product, and replaces the old baked
 * `omnitrak-logo.png` image.
 */
function logoLockupHtml(
  siteUrl: string,
  padding = "32px 24px 16px 24px",
): string {
  return `<tr>
              <td align="center" style="padding:${padding};">
                <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
                  <tr>
                    <td style="vertical-align:middle;padding-right:10px;">
                      <img src="${siteUrl}/icons/otto-192.png" alt="" width="44" height="44" style="display:block;width:44px;height:44px;border:0;outline:none;text-decoration:none;" />
                    </td>
                    <td style="vertical-align:middle;">
                      <span style="font-family:${EMAIL_FONT_STACK};font-size:28px;font-weight:700;line-height:1;letter-spacing:-0.02em;color:${BRAND_GREEN};">OmniTrak</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`;
}

/**
 * Otto speaking: his head beside a green speech bubble. `bodyHtml` must already
 * be escaped. Table-based so Gmail and Outlook keep the side-by-side layout.
 */
function ottoSaysHtml(siteUrl: string, bodyHtml: string): string {
  return `<tr>
              <td style="padding:18px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td width="52" style="width:52px;vertical-align:top;padding-right:12px;">
                      <img src="${siteUrl}/icons/otto-192.png" alt="${MASCOT_NAME}" width="48" height="48" style="display:block;width:48px;height:48px;border:0;outline:none;text-decoration:none;" />
                    </td>
                    <td style="vertical-align:top;padding:14px 16px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:4px 14px 14px 14px;">
                      <p style="margin:0;font-size:15px;line-height:1.7;color:#0f172a;">${bodyHtml}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`;
}

/** Otto's sign-off line, set just above an email's footer. */
function ottoSignOffHtml(padding = "20px 24px 0 24px"): string {
  return `<tr>
              <td style="padding:${padding};">
                <p style="margin:0;font-size:14px;line-height:1.7;color:#334155;text-align:center;">${EMAIL_SIGN_OFF}</p>
              </td>
            </tr>`;
}

/**
 * Inbox preview text: shown beside the subject in most clients, hidden in the
 * body. Pass already-escaped text.
 */
function preheaderHtml(previewText: string): string {
  return `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f6f8fb;opacity:0;">${previewText}</div>`;
}

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error("RESEND_API_KEY must be set");
  return new Resend(apiKey);
}

const FROM_ADDRESS = EMAIL_FROM_ADDRESS;

export async function sendWelcomeEmail(params: {
  to: string;
  name?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  const firstName = params.name?.split(" ")[0]?.trim() || "there";

  const subject = "Welcome to OmniTrak 🎉";

  const text = [
    `Hi ${firstName},`,
    "",
    "Welcome to OmniTrak — your all-in-one personal finance tracker.",
    "",
    `🎁 Your account comes with a ${TRIAL_DURATION_DAYS}-day Pro free trial — no card required.`,
    `For the next ${TRIAL_DURATION_DAYS} days you get full Pro access, including:`,
    "• Email reminders for bills and reminder lists",
    "• Unlimited reminders",
    "• Partner sharing (invite by email)",
    "• Custom expense categories",
    "",
    "Here's what you can do right away:",
    "• Track your expenses and categorize spending",
    "• Manage recurring bills and never miss a due date",
    "• Set savings goals and monitor progress",
    "• Manage your to-buy and to-do lists",
    "• Use built-in debt payoff and savings calculators",
    "",
    "Get started here:",
    `${siteUrl}/dashboard`,
    "",
    `When your ${TRIAL_DURATION_DAYS}-day trial ends you'll move to the free plan automatically — upgrade anytime to keep Pro features:`,
    `${siteUrl}/account/subscription`,
    "",
    "If you have any questions, feel free to reach out.",
    "",
    "Thanks for joining,",
    EMAIL_SENDER_NAME,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>Welcome to OmniTrak</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:'Schibsted Grotesk',Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            <!-- Logo -->
            ${logoLockupHtml(siteUrl, "32px 24px 16px 24px")}

            <!-- Heading -->
            <tr>
              <td style="padding:0 24px;text-align:center;">
                <h1 style="margin:0;font-size:26px;line-height:1.3;font-weight:700;color:#0f172a;">
                  Welcome to OmniTrak, ${firstName}! 🎉
                </h1>
              </td>
            </tr>

            <!-- Intro -->
            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
                  Your account is all set. OmniTrak helps you stay on top of your finances — tracking expenses, bills, goals, and more in one place.
                </p>
              </td>
            </tr>

            <!-- Pro trial banner -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding:16px 18px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">
                      <p style="margin:0;font-size:12px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:0.05em;">🎁 ${TRIAL_DURATION_DAYS}-Day Pro Free Trial</p>
                      <p style="margin:6px 0 0 0;font-size:15px;font-weight:700;color:#0f172a;">You've got full Pro access for ${TRIAL_DURATION_DAYS} days — no card required.</p>
                      <p style="margin:8px 0 0 0;font-size:13px;line-height:1.7;color:#475569;">
                        Until then, enjoy email reminders, unlimited reminders, partner sharing, and custom expense categories. When your trial ends, you'll move to the free plan automatically.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Feature list -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">

                  <tr>
                    <td style="padding:12px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                      <p style="margin:0;font-size:14px;font-weight:700;color:#0f172a;">💰 Expense Tracker</p>
                      <p style="margin:4px 0 0 0;font-size:13px;line-height:1.6;color:#475569;">Log daily spending and categorize your expenses to see where your money goes.</p>
                    </td>
                  </tr>

                  <tr><td style="padding:6px 0;"></td></tr>

                  <tr>
                    <td style="padding:12px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                      <p style="margin:0;font-size:14px;font-weight:700;color:#0f172a;">📋 Bills Board</p>
                      <p style="margin:4px 0 0 0;font-size:13px;line-height:1.6;color:#475569;">Track recurring bills, mark them paid, and set due dates so nothing slips through.</p>
                    </td>
                  </tr>

                  <tr><td style="padding:6px 0;"></td></tr>

                  <tr>
                    <td style="padding:12px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                      <p style="margin:0;font-size:14px;font-weight:700;color:#0f172a;">🎯 Goals & Savings</p>
                      <p style="margin:4px 0 0 0;font-size:13px;line-height:1.6;color:#475569;">Set short-term and long-term savings goals and track your progress toward them.</p>
                    </td>
                  </tr>

                  <tr><td style="padding:6px 0;"></td></tr>

                  <tr>
                    <td style="padding:12px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                      <p style="margin:0;font-size:14px;font-weight:700;color:#0f172a;">🧮 Calculators</p>
                      <p style="margin:4px 0 0 0;font-size:13px;line-height:1.6;color:#475569;">Use the debt payoff and savings calculators to plan your financial future.</p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>

            <!-- CTA -->
            <tr>
              <td align="center" style="padding:28px 24px 8px 24px;">
                <a
                  href="${siteUrl}/dashboard"
                  style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;line-height:20px;padding:14px 32px;border-radius:8px;"
                >
                  Go to your Dashboard →
                </a>
              </td>
            </tr>

            <!-- Upgrade nudge -->
            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:13px;line-height:1.7;color:#64748b;text-align:center;">
                  Love the Pro features during your trial? <a href="${siteUrl}/account/subscription" style="color:#16A34A;text-decoration:none;font-weight:600;">Upgrade to Pro</a> anytime to keep them after your ${TRIAL_DURATION_DAYS} days.
                </p>
              </td>
            </tr>

            <!-- Sign-off -->
            ${ottoSignOffHtml()}

            <!-- Footer -->
            <tr>
              <td style="padding:20px 24px 28px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">
                  OmniTrak &bull; Your all-in-one personal tracker for expenses, payments, and reminders
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.to,
      subject,
      text,
      html,
    });
    if (error) return { ok: false, error: `Welcome email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Welcome email failed: ${message}` };
  }
}

export async function sendPhoneChangedEmail(params: {
  to: string;
  name?: string;
  newPhone: string;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  const firstName = params.name?.split(" ")[0]?.trim() || "there";
  const subject = "Your phone number was updated — OmniTrak";

  const text = [
    `Hi ${firstName},`,
    "",
    "This is a confirmation that the phone number on your OmniTrak account has been updated.",
    "",
    `New phone number: ${params.newPhone}`,
    "",
    "If you made this change, no further action is needed.",
    "",
    "If you did not make this change, please secure your account immediately:",
    `${siteUrl}/account/security`,
    "",
    SECURITY_EMAIL_SIGN_OFF,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>Phone number updated</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:'Schibsted Grotesk',Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            <!-- Logo -->
            ${logoLockupHtml(siteUrl, "28px 24px 14px 24px")}

            <!-- Heading -->
            <tr>
              <td style="padding:8px 24px 0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">Phone number updated</h1>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
                  Hi ${firstName}, the phone number on your OmniTrak account has been successfully updated.
                </p>
              </td>
            </tr>

            <!-- New phone highlight -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding:14px 18px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;">
                      <p style="margin:0;font-size:13px;font-weight:600;color:#15803d;text-transform:uppercase;letter-spacing:0.05em;">New phone number</p>
                      <p style="margin:4px 0 0 0;font-size:16px;font-weight:700;color:#0f172a;">${params.newPhone}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Security note -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <p style="margin:0;font-size:13px;line-height:1.7;color:#64748b;">
                  If you made this change, no further action is needed. If you did not request this update, please secure your account immediately.
                </p>
              </td>
            </tr>

            <!-- CTA -->
            <tr>
              <td align="center" style="padding:20px 24px 8px 24px;">
                <a href="${siteUrl}/account/security" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;line-height:20px;padding:10px 16px;border-radius:6px;">Review Account Security</a>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:22px 24px 24px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">OmniTrak &bull; Your all-in-one personal tracker for everything</p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: SECURITY_EMAIL_FROM_ADDRESS,
      to: params.to,
      subject,
      text,
      html,
    });
    if (error) return { ok: false, error: `Phone changed email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Phone changed email failed: ${message}` };
  }
}

/** "Friday, December 4" (long) or "Dec 4" (short) for a YYYY-MM-DD day; the raw string if it won't parse. */
function formatEmailDay(ymd: string, style: "long" | "short"): string {
  const date = new Date(`${ymd}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return ymd;
  return new Intl.DateTimeFormat(
    "en-US",
    style === "long"
      ? { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }
      : { month: "short", day: "numeric", timeZone: "UTC" },
  ).format(date);
}

/**
 * The morning reminder email, in Otto's voice: "Otto wants to remind you about…".
 * Lists every bill and to-do reminder due today.
 */
export async function sendReminderEmail(params: {
  to: string;
  items: { title: string; body: string }[];
  todayYmd: string;
  userId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  const unsubUrl = params.userId ? generateUnsubscribeUrl(params.userId) : null;
  const count = params.items.length;
  const about = count === 1 ? "something" : `${count} things`;
  const headline = `${OTTO_REMINDS_YOU} about ${about}`;
  const longDay = formatEmailDay(params.todayYmd, "long");
  // The date keeps each day's email out of the previous day's Gmail thread.
  const subject = `${headline} • ${formatEmailDay(params.todayYmd, "short")}`;
  const preview = params.items.map((item) => item.title).join(" • ");

  const text = [
    `Hi there! It's ${MASCOT_NAME}, keeping an eye on your bills and reminders.`,
    "",
    `${headline} today, ${longDay}:`,
    "",
    ...params.items.map((item) => `• ${item.title}\n  ${item.body}`),
    "",
    `See them in OmniTrak: ${siteUrl}/dashboard/notifications`,
    "",
    EMAIL_SIGN_OFF,
    "",
    unsubUrl
      ? `Unsubscribe from reminder emails: ${unsubUrl}`
      : "To stop reminder emails, update your notification preferences in OmniTrak.",
  ].join("\n");

  const itemRows = params.items
    .map(
      (item) => `
            <tr>
              <td style="padding:0 0 8px 0;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding:12px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid ${BRAND_GREEN};border-radius:10px;">
                      <p style="margin:0;font-size:14px;font-weight:700;color:#0f172a;">🔔 ${escapeHtml(item.title)}</p>
                      <p style="margin:5px 0 0 0;font-size:13px;line-height:1.6;color:#475569;">${escapeHtml(item.body)}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>${escapeHtml(headline)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:${EMAIL_FONT_STACK};color:#0f172a;">
    ${preheaderHtml(escapeHtml(preview))}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            <!-- Logo -->
            ${logoLockupHtml(siteUrl, "28px 24px 14px 24px")}

            <!-- Heading -->
            <tr>
              <td style="padding:0 24px 0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">${escapeHtml(headline)}</h1>
              </td>
            </tr>

            <!-- Otto's intro -->
            ${ottoSaysHtml(
              siteUrl,
              `Hi there! It&#39;s ${MASCOT_NAME}, keeping an eye on your bills and reminders. Here&#39;s what needs you today, <strong>${escapeHtml(longDay)}</strong>.`,
            )}

            <!-- Items -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  ${itemRows}
                </table>
              </td>
            </tr>

            <!-- CTA -->
            <tr>
              <td align="center" style="padding:24px 24px 8px 24px;">
                <a href="${siteUrl}/dashboard/notifications" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;line-height:20px;padding:12px 18px;border-radius:8px;">View reminders in OmniTrak</a>
              </td>
            </tr>

            <!-- Sign-off -->
            ${ottoSignOffHtml()}

            <!-- Footer -->
            <tr>
              <td style="padding:20px 24px 8px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">
                  OmniTrak &bull; Your all-in-one personal tracker for expenses, payments, and reminders
                </p>
              </td>
            </tr>

            ${unsubUrl ? unsubscribeFooterHtml(unsubUrl) : `<tr><td style="padding:0 24px 24px 24px;text-align:center;"><p style="margin:0;font-size:11px;color:#94a3b8;">To stop receiving reminder emails, update your <a href="${siteUrl}/account/notifications" style="color:#94a3b8;text-decoration:underline;">notification preferences</a>.</p></td></tr>`}

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.to,
      subject,
      text,
      html,
      ...(unsubUrl ? {
        headers: {
          "List-Unsubscribe": `<${unsubUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      } : {}),
    });
    if (error) return { ok: false, error: `Reminder email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Reminder email failed: ${message}` };
  }
}

function buildAdminBroadcastEmail(params: {
  subject: string;
  bodyHtml: string;
  bodyText: string;
  /** Pass generateUnsubscribeUrl(userId) or UNSUB_PLACEHOLDER for batch sends. */
  unsubscribeUrl?: string;
}): { subject: string; html: string; text: string } {
  const siteUrl = getBaseUrl();
  const subject = params.subject.trim() || `A message from ${MASCOT_NAME} at OmniTrak`;
  const bodyHtml = params.bodyHtml.trim();
  const bodyText = (params.bodyText.trim() || bodyHtml.replace(/<[^>]*>/g, "")).trim();

  const text = [
    bodyText || subject,
    "",
    `Open OmniTrak: ${siteUrl}/dashboard`,
    "",
    EMAIL_SIGN_OFF,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>${subject.replace(/</g, "&lt;")}</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:'Schibsted Grotesk',Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            ${logoLockupHtml(siteUrl, "28px 24px 14px 24px")}

            <tr>
              <td style="padding:0 24px 0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">${subject.replace(/</g, "&lt;")}</h1>
              </td>
            </tr>

            <tr>
              <td style="padding:20px 24px 0 24px;">
                <div style="font-size:15px;line-height:1.7;color:#334155;">
                  ${bodyHtml || `<p style="margin:0;">${bodyText.replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`}
                </div>
              </td>
            </tr>

            <tr>
              <td align="center" style="padding:24px 24px 8px 24px;">
                <a href="${siteUrl}/dashboard" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;line-height:20px;padding:12px 18px;border-radius:8px;">Open OmniTrak</a>
              </td>
            </tr>

            <tr>
              <td style="padding:20px 24px 8px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">
                  OmniTrak &bull; Your all-in-one personal tracker for expenses, payments, and reminders
                </p>
              </td>
            </tr>

            ${params.unsubscribeUrl ? unsubscribeFooterHtml(params.unsubscribeUrl) : ""}

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

export async function sendAdminBroadcastEmail(params: {
  to: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { subject, html, text } = buildAdminBroadcastEmail(params);

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.to,
      subject,
      text,
      html,
    });
    if (error) return { ok: false, error: `Admin broadcast email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Admin broadcast email failed: ${message}` };
  }
}

/**
 * Bulk send via Resend's batch API. Handles up to 100 emails per call and
 * chunks larger lists. Each chunk is one HTTP request, so 57 users = 1 request.
 * Each email gets its own signed unsubscribe link via userId.
 */
export async function sendAdminBroadcastEmailBatch(params: {
  recipients: { email: string; userId: string }[];
  subject: string;
  bodyHtml: string;
  bodyText: string;
}): Promise<{ sent: number; failed: number; errors: string[] }> {
  const recipients = params.recipients.filter(
    (r) => r.email?.trim() && r.email.includes("@")
  );

  if (recipients.length === 0) return { sent: 0, failed: 0, errors: [] };

  // Build the template once using the placeholder so we avoid rebuilding per recipient.
  const { subject, html: baseHtml, text } = buildAdminBroadcastEmail({
    subject: params.subject,
    bodyHtml: params.bodyHtml,
    bodyText: params.bodyText,
    unsubscribeUrl: UNSUB_PLACEHOLDER,
  });

  let resend: ReturnType<typeof getResendClient>;
  try {
    resend = getResendClient();
  } catch (err) {
    return {
      sent: 0,
      failed: recipients.length,
      errors: [err instanceof Error ? err.message : String(err)],
    };
  }

  const BATCH_SIZE = 100;
  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const chunk = recipients.slice(i, i + BATCH_SIZE);
    const emails = chunk.map(({ email: to, userId }) => {
      const unsubUrl = generateUnsubscribeUrl(userId) ?? "#";
      const html = baseHtml.replaceAll(UNSUB_PLACEHOLDER, unsubUrl);
      return {
        from: FROM_ADDRESS,
        to,
        subject,
        html,
        text,
        headers: {
          "List-Unsubscribe": `<${unsubUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      };
    });

    try {
      const { data, error } = await resend.batch.send(emails);
      if (error) {
        failed += chunk.length;
        errors.push(error.message);
        continue;
      }
      const succeeded = Array.isArray(data?.data) ? data.data.length : chunk.length;
      sent += succeeded;
      failed += chunk.length - succeeded;
    } catch (err) {
      failed += chunk.length;
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  return { sent, failed, errors };
}

export async function sendReceivableInviteEmail(params: {
  to: string;
  ownerName: string;
  debtorName: string;
  description: string;
  amount: number;
  inviteUrl: string;
  notes?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  const subject = `${params.ownerName} says you owe them money — confirm on OmniTrak`;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const formattedAmount = params.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const notesRow = params.notes
    ? `<tr>
        <td style="padding:16px 24px 0 24px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:12px 16px;background:#fefce8;border:1px solid #fde68a;border-radius:10px;">
                <p style="margin:0;font-size:13px;font-weight:600;color:#92400e;">Note from ${esc(params.ownerName)}</p>
                <p style="margin:4px 0 0 0;font-size:13px;line-height:1.6;color:#78350f;">${esc(params.notes)}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : "";

  const text = [
    "Hi,",
    "",
    `${params.ownerName} has recorded a receivable on OmniTrak and says you owe them:`,
    `  For:    ${params.description}`,
    `  Amount: ${formattedAmount}`,
    params.notes ? `  Note:   ${params.notes}` : "",
    "",
    "Please log in to confirm or decline this:",
    params.inviteUrl,
    "",
    EMAIL_SIGN_OFF,
  ]
    .filter(Boolean)
    .join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>Receivable confirmation request</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:'Schibsted Grotesk',Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            ${logoLockupHtml(siteUrl, "32px 24px 16px 24px")}

            <tr>
              <td style="padding:0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">
                  You have a pending debt confirmation
                </h1>
              </td>
            </tr>

            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
                  <strong>${esc(params.ownerName)}</strong> has recorded a receivable on OmniTrak and is asking you to confirm that you owe them.
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding:16px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                      <p style="margin:0;font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;">For</p>
                      <p style="margin:4px 0 8px 0;font-size:15px;font-weight:600;color:#0f172a;">${esc(params.description)}</p>
                      <p style="margin:0;font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;">Amount</p>
                      <p style="margin:4px 0 0 0;font-size:22px;font-weight:700;color:#dc2626;">${formattedAmount}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            ${notesRow}

            <tr>
              <td align="center" style="padding:28px 24px 8px 24px;">
                <a href="${params.inviteUrl}" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;line-height:20px;padding:14px 32px;border-radius:8px;">
                  Confirm or Decline →
                </a>
              </td>
            </tr>

            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:13px;line-height:1.7;color:#64748b;text-align:center;">
                  You'll need to log in to OmniTrak (or create a free account) to respond.
                </p>
              </td>
            </tr>

            ${ottoSignOffHtml()}

            <tr>
              <td style="padding:20px 24px 28px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">
                  OmniTrak &bull; Your all-in-one personal tracker
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.to,
      subject,
      text,
      html,
    });
    if (error) return { ok: false, error: `Receivable invite email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Receivable invite email failed: ${message}` };
  }
}

export async function sendReferralInviteEmail(params: {
  to: string;
  inviterName: string;
  link: string;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  // inviterName comes from user-writable `full_name`, and it reaches the subject
  // line and the plaintext body where HTML escaping does not apply. Sanitize
  // again here so no caller can turn this template into a phishing vehicle sent
  // from our own verified domain.
  const inviterName = sanitizeInviterName(params.inviterName);
  const subject = `${inviterName} invited you to OmniTrak`;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const text = [
    "Hi,",
    "",
    `${inviterName} uses OmniTrak to track bills, spending, and savings — and thought you'd like it too.`,
    "",
    `Sign up with their link and your account starts with a ${TRIAL_DURATION_DAYS}-day Pro free trial — no card required:`,
    params.link,
    "",
    "With OmniTrak you can:",
    "• Track expenses and categorize your spending",
    "• Never miss a bill with due-date reminders",
    "• Set savings goals and watch them grow",
    "• Keep to-buy and to-do lists in one place",
    "",
    EMAIL_SIGN_OFF,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>${esc(inviterName)} invited you to OmniTrak</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:'Schibsted Grotesk',Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            ${logoLockupHtml(siteUrl, "32px 24px 16px 24px")}

            <tr>
              <td style="padding:0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">
                  ${esc(inviterName)} invited you to OmniTrak
                </h1>
              </td>
            </tr>

            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
                  <strong>${esc(inviterName)}</strong> uses OmniTrak to stay on top of bills, spending, and savings — and thought you'd find it useful too.
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding:16px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                      <p style="margin:0;font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;">Your invitation includes</p>
                      <p style="margin:6px 0 0 0;font-size:16px;font-weight:700;color:${BRAND_GREEN};">${TRIAL_DURATION_DAYS}-day Pro free trial</p>
                      <p style="margin:4px 0 0 0;font-size:13px;line-height:1.6;color:#64748b;">No card required. Move to the free plan automatically when it ends.</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td align="center" style="padding:28px 24px 8px 24px;">
                <a href="${params.link}" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;line-height:20px;padding:14px 32px;border-radius:8px;">
                  Accept invitation &rarr;
                </a>
              </td>
            </tr>

            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:13px;line-height:1.7;color:#64748b;text-align:center;">
                  Track expenses &bull; Bill reminders &bull; Savings goals &bull; To-buy and to-do lists
                </p>
              </td>
            </tr>

            ${ottoSignOffHtml()}

            <tr>
              <td style="padding:20px 24px 28px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">
                  You received this because ${esc(inviterName)} shared their OmniTrak invite link with you.
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.to,
      subject,
      text,
      html,
    });
    if (error) return { ok: false, error: `Referral invite email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Referral invite email failed: ${message}` };
  }
}

/**
 * Product announcement: the redesign, the birth-month Pro perk, and referrals
 * as the other way to earn Pro.
 *
 * Marketing rather than transactional, so it carries the unsubscribe footer and
 * honours the same opt-out as reminder emails.
 */
export async function sendRedesignAnnouncementEmail(params: {
  to: string;
  name?: string;
  /** Personal referral link, so the referral section is actionable from the email. */
  referralLink: string;
  /** True once the user has set their birth month — changes which perk copy they see. */
  hasBirthMonth: boolean;
  /** Needed for the one-click unsubscribe link; omit and the footer points at preferences. */
  userId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  const unsubUrl = params.userId ? generateUnsubscribeUrl(params.userId) : null;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const firstName = (params.name ?? "").trim().split(" ")[0];
  const greeting = firstName ? `Hi ${firstName},` : "Hi,";
  const subject = "OmniTrak has a new look — and two ways to get Pro free";
  const profileUrl = `${siteUrl}/account/profile`;
  const referralUrl = `${siteUrl}/dashboard/referrals`;

  const birthMonthLine = params.hasBirthMonth
    ? "Yours is already set, so it happens automatically — nothing for you to do."
    : "Set your birth month on your profile to switch it on.";

  const text = [
    greeting,
    "",
    "OmniTrak has been redesigned around the questions you actually open it to answer.",
    "",
    "Bills now group by what needs you — overdue, due this week, later this month — each with its own running total, plus a month calendar showing every due date at a glance. Marking one paid is a single tap on the row.",
    "",
    "Expenses now tells you whether a month is heavy: what you have spent, what it projects to by month end, and how that compares with your own recent months.",
    "",
    "TWO WAYS TO GET PRO FREE",
    "",
    "1. Your birth month",
    `Pro is free for your whole birth month, every year. ${birthMonthLine}`,
    "Your birth month can only be set once and cannot be changed afterwards, so please choose carefully.",
    profileUrl,
    "",
    "2. Invite friends",
    `Every ${REFERRAL_SIGNUPS_PER_REWARD} friends who join through your link earns you ${REFERRAL_SIGNUP_REWARD_MONTHS} free month of Pro, and every friend who upgrades earns you ${REFERRAL_CONVERSION_REWARD_MONTHS} more. It stacks, with no cap.`,
    params.referralLink,
    "",
    EMAIL_SIGN_OFF,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>OmniTrak has a new look</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:${EMAIL_FONT_STACK};color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            ${logoLockupHtml(siteUrl, "32px 24px 16px 24px")}

            <tr>
              <td style="padding:0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">
                  A new look, and two ways to get Pro free
                </h1>
              </td>
            </tr>

            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
                  ${esc(greeting)} OmniTrak has been redesigned around the questions you actually open it to answer.
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0 0 10px 0;font-size:15px;line-height:1.7;color:#334155;">
                  <strong>Bills</strong> now group by what needs you — overdue, due this week, later this month — each with its own running total, plus a month calendar showing every due date at a glance. Marking one paid is a single tap on the row.
                </p>
                <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
                  <strong>Expenses</strong> now tells you whether a month is heavy: what you have spent, what it projects to by month end, and how that compares with your own recent months.
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:24px 24px 0 24px;">
                <p style="margin:0;font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;">Two ways to get Pro free</p>
              </td>
            </tr>

            <tr>
              <td style="padding:12px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding:16px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                      <p style="margin:0;font-size:16px;font-weight:700;color:${BRAND_GREEN};">1. Your birth month</p>
                      <p style="margin:6px 0 0 0;font-size:14px;line-height:1.7;color:#334155;">
                        Pro is free for your whole birth month, every year. ${esc(birthMonthLine)}
                      </p>
                      <p style="margin:8px 0 0 0;font-size:13px;line-height:1.6;color:#64748b;">
                        Your birth month can only be set once and cannot be changed afterwards, so please choose carefully.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:12px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding:16px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
                      <p style="margin:0;font-size:16px;font-weight:700;color:${BRAND_GREEN};">2. Invite friends</p>
                      <p style="margin:6px 0 0 0;font-size:14px;line-height:1.7;color:#334155;">
                        Every ${REFERRAL_SIGNUPS_PER_REWARD} friends who join through your link earns you ${REFERRAL_SIGNUP_REWARD_MONTHS} free month of Pro, and every friend who upgrades earns you ${REFERRAL_CONVERSION_REWARD_MONTHS} more. It stacks, with no cap.
                      </p>
                      <p style="margin:8px 0 0 0;font-size:13px;line-height:1.6;word-break:break-all;">
                        <a href="${params.referralLink}" style="color:${BRAND_GREEN};text-decoration:underline;">${esc(params.referralLink)}</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td align="center" style="padding:28px 24px 8px 24px;">
                <a href="${params.hasBirthMonth ? referralUrl : profileUrl}" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;line-height:20px;padding:14px 32px;border-radius:8px;">
                  ${params.hasBirthMonth ? "Share your link &rarr;" : "Set your birth month &rarr;"}
                </a>
              </td>
            </tr>

            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:13px;line-height:1.7;color:#64748b;text-align:center;">
                  Bills &bull; Spending pace &bull; Savings goals &bull; To-buy and to-do lists
                </p>
              </td>
            </tr>

            ${ottoSignOffHtml("20px 24px 16px 24px")}

            ${unsubUrl ? unsubscribeFooterHtml(unsubUrl) : `<tr><td style="padding:0 24px 24px 24px;text-align:center;"><p style="margin:0;font-size:11px;color:#94a3b8;">To stop receiving emails like this, update your <a href="${siteUrl}/account/notifications" style="color:#94a3b8;text-decoration:underline;">notification preferences</a>.</p></td></tr>`}

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.to,
      subject,
      text: unsubUrl ? `${text}\n\nUnsubscribe: ${unsubUrl}` : text,
      html,
      ...(unsubUrl ? { headers: { "List-Unsubscribe": `<${unsubUrl}>` } } : {}),
    });
    if (error) return { ok: false, error: `Redesign announcement email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Redesign announcement email failed: ${message}` };
  }
}

/**
 * Escapes text that came from a user before it is dropped into an email's HTML.
 * `full_name` is user-writable, so an unescaped name is markup injection into a
 * message sent from our own verified domain.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Renders a label/value row for the details table in the new-signup alert. */
function alertDetailRowHtml(label: string, value: string): string {
  return `<tr>
                    <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#64748b;white-space:nowrap;vertical-align:top;">${label}</td>
                    <td style="padding:10px 0 10px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;line-height:1.5;font-weight:600;color:#0f172a;text-align:right;word-break:break-word;">${value}</td>
                  </tr>`;
}

/**
 * Internal alert to the team when someone creates an account. Not user mail —
 * no unsubscribe footer, and the recipients come from
 * `getAdminAlertRecipients()` rather than from the users table.
 */
export async function sendNewUserSignupAlertEmail(params: {
  to: string[];
  userEmail: string;
  name?: string | null;
  /** Supabase auth provider, e.g. "email" or "google". */
  provider?: string | null;
  signedUpAt?: Date;
  /** Total accounts including this one, when it could be counted. */
  totalUsers?: number | null;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  const recipients = params.to.filter((address) => address.includes("@"));
  if (recipients.length === 0) return { ok: false, error: "No admin alert recipients configured." };

  // sanitizeInviterName also strips the CR/LF that a user-set name could use to
  // inject a mail header; it substitutes "A friend" when nothing is left, which
  // would read as a real name here, so decide on emptiness before calling it.
  const rawName = (params.name ?? "").trim();
  const displayName = rawName ? sanitizeInviterName(rawName) : "—";
  // Supabase reports "email" for both password and magic-link signups, so the
  // label stays generic rather than claiming a password was set.
  const provider = (params.provider ?? "email").trim().toLowerCase() || "email";
  const providerLabel =
    provider === "email" ? "Email" : provider.charAt(0).toUpperCase() + provider.slice(1);
  const signedUpAt = params.signedUpAt ?? new Date();
  const when = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: ADMIN_ALERT_TIME_ZONE,
  }).format(signedUpAt);
  const totalLine =
    typeof params.totalUsers === "number"
      ? `That makes ${params.totalUsers.toLocaleString("en-US")} account${params.totalUsers === 1 ? "" : "s"} in total.`
      : null;

  const subject = `New OmniTrak signup • ${params.userEmail}`;

  const text = [
    "Someone just created an OmniTrak account.",
    "",
    `Name: ${displayName}`,
    `Email: ${params.userEmail}`,
    `Signed up with: ${providerLabel}`,
    `When: ${when} (${ADMIN_ALERT_TIME_ZONE})`,
    ...(totalLine ? ["", totalLine] : []),
    "",
    "See them in admin:",
    `${siteUrl}/admin/users`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>New signup</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:'Schibsted Grotesk',Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            <!-- Logo -->
            ${logoLockupHtml(siteUrl, "28px 24px 14px 24px")}

            <!-- Heading -->
            <tr>
              <td style="padding:8px 24px 0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">🎉 New signup</h1>
                <p style="margin:8px 0 0 0;font-size:15px;line-height:1.7;color:#334155;">Someone just created an OmniTrak account.</p>
              </td>
            </tr>

            <!-- Details -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  ${alertDetailRowHtml("Name", escapeHtml(displayName))}
                  ${alertDetailRowHtml("Email", escapeHtml(params.userEmail))}
                  ${alertDetailRowHtml("Signed up with", escapeHtml(providerLabel))}
                  ${alertDetailRowHtml("When", `${when} <span style="font-weight:400;color:#64748b;">(${ADMIN_ALERT_TIME_ZONE})</span>`)}
                </table>
              </td>
            </tr>
${
  totalLine
    ? `
            <!-- Total accounts -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td style="padding:14px 18px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;text-align:center;">
                      <p style="margin:0;font-size:14px;line-height:1.6;font-weight:600;color:#15803d;">${totalLine}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`
    : ""
}
            <!-- CTA -->
            <tr>
              <td align="center" style="padding:24px 24px 8px 24px;">
                <a href="${siteUrl}/admin/users" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;line-height:20px;padding:10px 16px;border-radius:6px;">Open admin users</a>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:22px 24px 24px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">OmniTrak &bull; Internal admin alert &bull; sent once per new account</p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: recipients,
      subject,
      text,
      html,
    });
    if (error) return { ok: false, error: `New signup alert email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `New signup alert email failed: ${message}` };
  }
}

export type SupportTranscriptLine = { role: "user" | "assistant"; text: string };

/**
 * A visitor's "Contact support" message from the landing-page chat, sent to the
 * team. Reply-To is the visitor's address, so answering the email answers them.
 * Everything in it is visitor-supplied, so every field is escaped.
 */
export async function sendSupportRequestEmail(params: {
  to: string[];
  name?: string | null;
  email: string;
  message: string;
  /** The chat that led up to the request, oldest first. */
  transcript?: SupportTranscriptLine[];
  sentAt?: Date;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  const recipients = params.to.filter((address) => address.includes("@"));
  if (recipients.length === 0) return { ok: false, error: "No support recipients configured." };

  const displayName = params.name?.trim() || "—";
  const transcript = params.transcript ?? [];
  const when = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: ADMIN_ALERT_TIME_ZONE,
  }).format(params.sentAt ?? new Date());
  const speaker = (role: SupportTranscriptLine["role"]) => (role === "user" ? "Visitor" : "Assistant");

  const subject = `Support request • ${params.email}`;

  const text = [
    "A visitor sent a message from the website chat.",
    "",
    `Name: ${displayName}`,
    `Email: ${params.email}`,
    `When: ${when} (${ADMIN_ALERT_TIME_ZONE})`,
    "",
    "Message:",
    params.message,
    ...(transcript.length > 0
      ? ["", "Chat before the request:", ...transcript.map((line) => `${speaker(line.role)}: ${line.text}`)]
      : []),
    "",
    "Reply to this email to answer them directly.",
  ].join("\n");

  const transcriptHtml =
    transcript.length > 0
      ? `
            <!-- Transcript -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#64748b;">Chat before the request</p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border:1px solid #e2e8f0;border-radius:10px;">
                  ${transcript
                    .map(
                      (line) => `<tr>
                    <td style="padding:10px 14px;border-bottom:1px solid #f1f5f9;font-size:13px;line-height:1.6;color:#334155;white-space:pre-wrap;word-break:break-word;"><strong style="color:${line.role === "user" ? "#0f172a" : BRAND_GREEN};">${speaker(line.role)}:</strong> ${escapeHtml(line.text)}</td>
                  </tr>`,
                    )
                    .join("")}
                </table>
              </td>
            </tr>`
      : "";

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>Support request</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:'Schibsted Grotesk',Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            <!-- Logo -->
            ${logoLockupHtml(siteUrl, "28px 24px 14px 24px")}

            <!-- Heading -->
            <tr>
              <td style="padding:8px 24px 0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">New support request</h1>
                <p style="margin:8px 0 0 0;font-size:15px;line-height:1.7;color:#334155;">A visitor sent a message from the website chat.</p>
              </td>
            </tr>

            <!-- Details -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  ${alertDetailRowHtml("Name", escapeHtml(displayName))}
                  ${alertDetailRowHtml("Email", escapeHtml(params.email))}
                  ${alertDetailRowHtml("When", `${when} <span style="font-weight:400;color:#64748b;">(${ADMIN_ALERT_TIME_ZONE})</span>`)}
                </table>
              </td>
            </tr>

            <!-- Message -->
            <tr>
              <td style="padding:20px 24px 0 24px;">
                <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#64748b;">Message</p>
                <div style="padding:14px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:15px;line-height:1.7;color:#0f172a;white-space:pre-wrap;word-break:break-word;">${escapeHtml(params.message)}</div>
              </td>
            </tr>
${transcriptHtml}
            <!-- CTA -->
            <tr>
              <td align="center" style="padding:24px 24px 8px 24px;">
                <a href="mailto:${encodeURIComponent(params.email)}" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;line-height:20px;padding:10px 16px;border-radius:6px;">Reply to ${escapeHtml(params.email)}</a>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:22px 24px 24px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">Internal support request &bull; sent from the landing page chat</p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: recipients,
      replyTo: params.email,
      subject,
      text,
      html,
    });
    if (error) return { ok: false, error: `Support request email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Support request email failed: ${message}` };
  }
}

/**
 * The 6-digit code for two-step verification: signing in with a password, or turning
 * the feature on or off at /account/security. Transactional, so no unsubscribe link.
 */
export async function sendTwoFactorCodeEmail(params: {
  to: string;
  name?: string;
  code: string;
  purpose: TwoFactorPurpose;
}): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = getBaseUrl();
  const firstName = escapeHtml(params.name?.split(" ")[0]?.trim() || "there");
  const copy = TWO_FACTOR_EMAIL_PURPOSE_COPY[params.purpose];
  const subject = `${params.code} is your OmniTrak verification code`;
  const notYou =
    params.purpose === "sign_in"
      ? "If this wasn't you, someone knows your password. Reset it now — they can't get in without this code."
      : "If you didn't ask for this, you can ignore this email. Nothing changes until the code is entered.";

  const text = [
    `Hi ${params.name?.split(" ")[0]?.trim() || "there"},`,
    "",
    copy.body,
    "",
    `Your code: ${params.code}`,
    "",
    `It expires in ${TWO_FACTOR_CODE_TTL_MINUTES} minutes. Never share it with anyone — OmniTrak will never ask you for it.`,
    "",
    notYou,
    ...(params.purpose === "sign_in" ? [`${siteUrl}/forgot-password`] : []),
    "",
    SECURITY_EMAIL_SIGN_OFF,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${FONT_LINK_HTML}
    <title>${copy.heading}</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f8fb;font-family:${EMAIL_FONT_STACK};color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f6f8fb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">

            <!-- Logo -->
            ${logoLockupHtml(siteUrl, "28px 24px 14px 24px")}

            <!-- Heading -->
            <tr>
              <td style="padding:8px 24px 0 24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#0f172a;">${copy.heading}</h1>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:16px 24px 0 24px;">
                <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">
                  Hi ${firstName}, ${copy.body.charAt(0).toLowerCase()}${copy.body.slice(1)}
                </p>
              </td>
            </tr>

            <!-- Code -->
            <tr>
              <td align="center" style="padding:24px 24px 0 24px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="padding:16px 28px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">
                      <p style="margin:0;font-family:'SFMono-Regular',Menlo,Consolas,'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:0.3em;color:${BRAND_GREEN};text-align:center;">${params.code}</p>
                    </td>
                  </tr>
                </table>
                <p style="margin:12px 0 0 0;font-size:13px;line-height:1.6;color:#64748b;text-align:center;">
                  Expires in ${TWO_FACTOR_CODE_TTL_MINUTES} minutes &bull; Never share this code
                </p>
              </td>
            </tr>

            <!-- Not you -->
            <tr>
              <td style="padding:24px 24px 0 24px;">
                <p style="margin:0;font-size:13px;line-height:1.7;color:#64748b;">${notYou}</p>
              </td>
            </tr>
${
  params.purpose === "sign_in"
    ? `
            <!-- CTA -->
            <tr>
              <td align="center" style="padding:20px 24px 8px 24px;">
                <a href="${siteUrl}/forgot-password" style="display:inline-block;background:#16A34A;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;line-height:20px;padding:10px 16px;border-radius:6px;">Reset my password</a>
              </td>
            </tr>
`
    : ""
}
            <!-- Footer -->
            <tr>
              <td style="padding:22px 24px 24px 24px;">
                <p style="margin:0;font-size:12px;line-height:1.7;color:#94a3b8;text-align:center;">OmniTrak &bull; Your all-in-one personal tracker for everything</p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from: SECURITY_EMAIL_FROM_ADDRESS,
      to: params.to,
      subject,
      text,
      html,
    });
    if (error) return { ok: false, error: `Two-factor code email failed: ${error.message}` };
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Two-factor code email failed: ${message}` };
  }
}
