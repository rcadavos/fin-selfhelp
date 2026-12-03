import { roundToCents } from "@shared/number-format";

import type { BillMonthItem } from "@/lib/api/bills";
import { BILL_CLOSED_STATUSES, BILL_DUE_SOON_DAYS, type BillStatus } from "@/lib/constants/bills";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** A bill's state this month, by the same rules as the web's Bills page. */
export function billStatus(item: BillMonthItem, today: Date): BillStatus {
  if (item.carriedTo) return "carried";
  if (item.amountPaid > 0 && item.amountPaid >= item.amountDue) return "paid";
  if (item.amountPaid > 0) return "partial";
  if (item.failed) return "failed";
  if (!item.due) return "scheduled";
  const days = Math.round((item.due.getTime() - today.getTime()) / MS_PER_DAY);
  if (days < 0) return "overdue";
  return days <= BILL_DUE_SOON_DAYS ? "due" : "scheduled";
}

/** Whole days from today to the bill's due date: negative once it has passed. */
export function daysUntilDue(item: BillMonthItem, today: Date): number | null {
  return item.due ? Math.round((item.due.getTime() - today.getTime()) / MS_PER_DAY) : null;
}

export function isClosedStatus(status: BillStatus): boolean {
  return BILL_CLOSED_STATUSES.includes(status);
}

export type BillsSummary = {
  /** Every bill in the month at its amount for the month; a skipped one keeps only what was paid. */
  total: number;
  paid: number;
  left: number;
  closedCount: number;
  count: number;
};

export function summariseBills(items: BillMonthItem[], today: Date): BillsSummary {
  let total = 0;
  let paid = 0;
  let closedCount = 0;
  for (const item of items) {
    total += item.carriedTo ? item.amountPaid : item.amountDue;
    paid += item.amountPaid;
    if (isClosedStatus(billStatus(item, today))) closedCount += 1;
  }
  return {
    total: roundToCents(total),
    paid: roundToCents(paid),
    left: roundToCents(Math.max(0, total - paid)),
    closedCount,
    count: items.length,
  };
}

/** Still to do first, soonest due first; then the paid and skipped ones. */
export function sortBillItems(items: BillMonthItem[], today: Date): BillMonthItem[] {
  const dueTime = (i: BillMonthItem) => i.due?.getTime() ?? Number.POSITIVE_INFINITY;
  return [...items].sort((a, b) => {
    const closedA = isClosedStatus(billStatus(a, today)) ? 1 : 0;
    const closedB = isClosedStatus(billStatus(b, today)) ? 1 : 0;
    return closedA - closedB || dueTime(a) - dueTime(b);
  });
}
