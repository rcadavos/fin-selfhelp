/**
 * Money spent in a month: everyday spending (expense entries) plus the bills paid that
 * month. Savings are not spending, so savings entries and payments on savings bills are
 * left out. The dashboard's "Spent this month" and "Total for this month" figures and
 * its "Spending this month" card all read these totals.
 *
 * Shared by the web app and the mobile app (`mobile/`), so it stays dependency-free
 * with relative imports only (see `number-format.ts`).
 */

import { isBillDueInPaidMonth } from "./billing-period";

/** The category that marks a bill or an entry as savings, not spending. */
export const SAVINGS_CATEGORY_ID = "savings";

/** The bill fields that decide whether a payment on it counts toward a month. */
export type SpendingBill = {
  category_id?: string | null;
  billing_period?: string | null;
  due_month?: number | null;
  created_at?: string | null;
  end_date?: string | null;
};

export type SpendingEntry = {
  amount: unknown;
  category_id?: string | null;
  created_at?: string | null;
};

export type SpendingBillPayment = {
  bill_id: unknown;
  paid_month?: string | null;
  amount_paid?: unknown;
};

/** A month's spending split into its two parts. */
export type MonthSpending = {
  expenses: number;
  billsPaid: number;
};

/**
 * Whether a bill is live and due in `ym` (YYYY-MM): created by then, not ended before
 * it, and due that month by its billing period.
 */
export function isBillActiveInMonth(bill: SpendingBill, ym: string): boolean {
  const createdYm = bill.created_at?.slice(0, 7);
  if (createdYm && createdYm > ym) return false;
  const endYm = bill.end_date?.slice(0, 7);
  if (endYm && endYm < ym) return false;
  return isBillDueInPaidMonth(bill, ym);
}

/** Everyday spending in `ym`: every non-savings entry created that month. */
export function expensesInMonth(entries: readonly SpendingEntry[], ym: string): number {
  return entries
    .filter((e) => e.category_id !== SAVINGS_CATEGORY_ID && (e.created_at ?? "").startsWith(ym))
    .reduce((s, e) => s + Number(e.amount ?? 0), 0);
}

/**
 * Bills paid in `ym`: payments recorded for that month on non-savings bills that are
 * due that month. Counting only bills due that month keeps it in step with the month's
 * bill total, so what is paid never reads as more than what was due.
 */
export function billsPaidInMonth(
  payments: readonly SpendingBillPayment[],
  billById: ReadonlyMap<string, SpendingBill>,
  ym: string,
): number {
  return payments
    .filter((p) => p.paid_month === ym)
    .reduce((s, p) => {
      const bill = billById.get(String(p.bill_id));
      if (!bill || bill.category_id === SAVINGS_CATEGORY_ID) return s;
      if (!isBillActiveInMonth(bill, ym)) return s;
      return s + Number(p.amount_paid ?? 0);
    }, 0);
}

/** Everything spent in the month: everyday spending plus bills paid. Zero for a month with no data. */
export function totalSpent(month: Partial<MonthSpending> | null | undefined): number {
  return (month?.expenses ?? 0) + (month?.billsPaid ?? 0);
}

/** The dashboard's two spending figures and the parts each is made of. */
export type MonthSpendingSummary = MonthSpending & {
  /** Bills paid plus everyday spending. */
  spent: number;
  /** The month's bills, paid and still to pay. */
  bills: number;
  /** All the month's bills plus everyday spending. */
  total: number;
};

/**
 * The month's spending as the dashboard shows it. `billsLeftToPay` is the same figure
 * the "Bills left to pay" card shows, so the total is always what is spent plus what
 * is still to pay. A balance carried to next month is not in it: it is next month's bill.
 */
export function summariseMonthSpending(
  month: Partial<MonthSpending> | null | undefined,
  billsLeftToPay: number,
): MonthSpendingSummary {
  const expenses = month?.expenses ?? 0;
  const billsPaid = month?.billsPaid ?? 0;
  const left = Math.max(0, billsLeftToPay);
  return {
    expenses,
    billsPaid,
    spent: totalSpent(month),
    bills: billsPaid + left,
    total: totalSpent(month) + left,
  };
}
