/**
 * A bill's `billing_period` and the `due_month` that goes with it: which months the
 * bill falls due in, and how those settings are stored. Shared by the web app and the
 * mobile app (`mobile/`), so it stays dependency-free with relative imports only
 * (see `number-format.ts`).
 */

/** How often a bill repeats, in the order the Recurrence picker lists them. */
export const BILLING_PERIODS = ["monthly", "quarterly", "semiannual", "yearly"] as const;

export type BillingPeriod = (typeof BILLING_PERIODS)[number];

export const BILLING_PERIOD_LABELS: Record<BillingPeriod, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  semiannual: "Semi-annual",
  yearly: "Yearly",
};

/** The short tag a bill row wears beside its name. */
export const BILLING_PERIOD_TAGS: Record<BillingPeriod, string> = {
  monthly: "MO",
  quarterly: "QTR",
  semiannual: "SEMI",
  yearly: "YR",
};

/** Months between a semi-annual bill's two due months. */
export const SEMIANNUAL_INTERVAL_MONTHS = 6;

/** How many months one payment of each billing period covers, for a bill's monthly cost. */
export const BILLING_PERIOD_MONTHS: Record<BillingPeriod, number> = {
  monthly: 1,
  quarterly: 3,
  semiannual: SEMIANNUAL_INTERVAL_MONTHS,
  yearly: 12,
};

/** Short month names, January first. */
export const BILL_MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** A stored `billing_period` as a known period. Anything unrecognised reads as monthly. */
export function normalizeBillingPeriod(raw: unknown): BillingPeriod {
  return (BILLING_PERIODS as readonly unknown[]).includes(raw) ? (raw as BillingPeriod) : "monthly";
}

/** Periods that store a `due_month`: a yearly bill's month, or the first of a semi-annual bill's two. */
export function billingPeriodUsesDueMonth(period: string | null | undefined): boolean {
  return period === "yearly" || period === "semiannual";
}

/**
 * A semi-annual bill's two due months, 0-based and earliest first: e.g. a bill due in
 * March and September gives [2, 8]. A missing `due_month` reads as January, like a yearly bill's.
 */
export function semiannualDueMonths0(dueMonth: number | null | undefined): [number, number] {
  const n = SEMIANNUAL_INTERVAL_MONTHS;
  const first0 = ((((dueMonth ?? 1) - 1) % n) + n) % n;
  return [first0, first0 + n];
}

/**
 * The `due_month` to store for a bill: null unless its period uses one. A semi-annual
 * bill keeps the first of its two months (1–6), so September is stored as March.
 */
export function dueMonthForStorage(
  period: string | null | undefined,
  dueMonth: number | null | undefined
): number | null {
  if (!billingPeriodUsesDueMonth(period) || dueMonth == null) return null;
  if (period === "semiannual") return semiannualDueMonths0(dueMonth)[0] + 1;
  return dueMonth;
}

/** "2026-03" → { year: 2026, month1to12: 3 }; null when malformed. */
function parseYm(ym: string): { year: number; month1to12: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!m) return null;
  const month1to12 = Number(m[2]);
  if (month1to12 < 1 || month1to12 > 12) return null;
  return { year: Number(m[1]), month1to12 };
}

/**
 * Whether a bill falls due in the paid month `paidMonthYm` (YYYY-MM), by its billing period:
 * - monthly (default): every month
 * - quarterly: the first month of each calendar quarter (Jan, Apr, Jul, Oct)
 * - semiannual: its `due_month` and the month six months on (e.g. Mar and Sep)
 * - yearly: only its `due_month`
 *
 * The same months `getCandidateDueDatesForBill` produces, so the Bills pages, the
 * dashboard and the reminder and auto-debit crons all agree on when a bill is due.
 */
export function isBillDueInPaidMonth(
  bill: { billing_period?: string | null; due_month?: number | null },
  paidMonthYm: string
): boolean {
  const ym = parseYm(paidMonthYm);
  if (!ym) return false;
  if (bill.billing_period === "yearly") return (bill.due_month ?? 1) === ym.month1to12;
  if (bill.billing_period === "semiannual") {
    return semiannualDueMonths0(bill.due_month).includes(ym.month1to12 - 1);
  }
  if (bill.billing_period === "quarterly") return (ym.month1to12 - 1) % 3 === 0;
  return true;
}

/**
 * The date a bill falls due inside `paidMonthYm`: its stored day, clamped to the month's
 * length so "the 31st" still lands in February. Null when it is not due that month or
 * has no valid due day. `due_date` is stored as `1970-01-DD`; only the day counts.
 */
export function billDueDateInMonth(
  bill: { due_date: string; billing_period?: string | null; due_month?: number | null },
  paidMonthYm: string
): Date | null {
  const ym = parseYm(paidMonthYm);
  if (!ym || !isBillDueInPaidMonth(bill, paidMonthYm)) return null;
  const day = Number(/^\d{4}-\d{2}-(\d{2})/.exec(bill.due_date)?.[1]);
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  const lastDay = new Date(ym.year, ym.month1to12, 0).getDate();
  return new Date(ym.year, ym.month1to12 - 1, Math.min(day, lastDay));
}

/** `1970-01-DD`, the form a bill's due day is stored in. */
export function dueDayForStorage(day: number): string {
  return `1970-01-${String(day).padStart(2, "0")}`;
}

/** The pair a semi-annual bill falls due in, in words: "Mar and Sep". */
export function semiannualMonthsLabel(dueMonth: number | null | undefined): string {
  const [first0, second0] = semiannualDueMonths0(dueMonth);
  return `${BILL_MONTH_NAMES[first0]} and ${BILL_MONTH_NAMES[second0]}`;
}
