// Billing periods are shared with the mobile app, so they are defined in
// `src/lib/shared/billing-period.ts` and re-exported here with the other bill constants.
export {
  BILLING_PERIODS,
  BILLING_PERIOD_LABELS,
  BILLING_PERIOD_MONTHS,
  BILLING_PERIOD_TAGS,
  SEMIANNUAL_INTERVAL_MONTHS,
  type BillingPeriod,
} from "@/lib/shared/billing-period";

/** A pay or un-pay that failed for a reason with no message of its own, e.g. a database error. */
export const BILL_PAYMENT_GENERIC_ERROR = "That payment couldn't be saved. Please try again.";

/** Shown instead of a stored `failure_reason` when the accounts feature is off for the user. */
export const AUTO_DEBIT_FAILURE_GENERIC_REASON = "Auto-debit did not go through.";

/**
 * Reminder days used for a bill whose auto-debit is inert because the user's app
 * mode switches auto-debit off, but whose `reminder_days_before` is NULL (the
 * bill form clears reminder days whenever auto-debit is on).
 *
 * Due-date-day only, so an inert auto-debit bill never silently claims a wider
 * reminder window than the user chose. Applied at read time — the stored column
 * is never rewritten, so switching back to Full cashflow restores auto-debit exactly.
 */
export const INERT_AUTO_DEBIT_REMINDER_DAYS: readonly number[] = [0];
