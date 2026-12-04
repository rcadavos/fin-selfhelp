import { MASCOT_NAME } from "./mascot";

/** The verified Resend address every email is sent from; only the display name varies. */
const EMAIL_ADDRESS = "info@omnitrak.cloud";

/**
 * OmniTrak emails arrive from Otto, the owl, and are signed by him. Security emails
 * (verification codes, account changes) are the exception: see SECURITY_EMAIL_*.
 */
export const EMAIL_SENDER_NAME = `${MASCOT_NAME} from OmniTrak`;

export const EMAIL_FROM_ADDRESS = `${EMAIL_SENDER_NAME} <${EMAIL_ADDRESS}>`;

/** The closing line under an email's body, plain text and HTML alike. */
export const EMAIL_SIGN_OFF = `— ${EMAIL_SENDER_NAME}`;

/**
 * Security emails stay plain OmniTrak, with no mascot: a verification code or an
 * account-change alert should read as coming from the product itself.
 */
export const SECURITY_EMAIL_FROM_ADDRESS = `OmniTrak <${EMAIL_ADDRESS}>`;

export const SECURITY_EMAIL_SIGN_OFF = "— The OmniTrak Team";

/** Otto's opener for the reminder email and the admin nudge templates. */
export const OTTO_REMINDS_YOU = `${MASCOT_NAME} wants to remind you`;
