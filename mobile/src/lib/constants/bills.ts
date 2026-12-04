/** Where the month's state of a bill stands. Mirrors the web's Bills page. */
export type BillStatus = "paid" | "partial" | "failed" | "overdue" | "due" | "scheduled" | "carried";

/** How far ahead a bill counts as "Due" rather than "Scheduled", in days (the web's `DUE_SOON_DAYS`). */
export const BILL_DUE_SOON_DAYS = 7;

/** A status in one or two words, as the web's Bills page names it. */
export const BILL_STATUS_LABELS: Record<BillStatus, string> = {
  paid: "Paid",
  partial: "Part paid",
  failed: "Failed",
  overdue: "Overdue",
  due: "Due",
  scheduled: "Scheduled",
  carried: "Skipped",
};

/** The pill's colors per status: only the ones that need you get a color. */
export const BILL_STATUS_PILL: Record<BillStatus, { container: string; label: string }> = {
  paid: { container: "bg-primary/10", label: "text-primary" },
  partial: { container: "bg-info/10", label: "text-info" },
  failed: { container: "bg-destructive/10", label: "text-destructive" },
  overdue: { container: "bg-destructive/10", label: "text-destructive" },
  due: { container: "bg-warning/10", label: "text-warning" },
  scheduled: { container: "bg-muted", label: "text-muted-foreground" },
  carried: { container: "bg-muted", label: "text-muted-foreground" },
};

/** Statuses that get no pill: a bill that is not due yet needs no label. The web's `UNSTAMPED_STATUSES`. */
export const BILL_UNPILLED_STATUSES: readonly BillStatus[] = ["scheduled"];

/** Statuses with nothing left to do this month. */
export const BILL_CLOSED_STATUSES: readonly BillStatus[] = ["paid", "carried"];

/** The category a bill added in the app is filed under; the web's `DEFAULT_EXPENSE_CATEGORY_ID`. */
export const DEFAULT_BILL_CATEGORY_ID = "other";

/** How far back and ahead of this month the Bills screen's month arrows go. */
export const BILL_MONTHS_BACK = 12;
export const BILL_MONTHS_AHEAD = 12;

/** Days of the month a bill can fall due on. */
export const BILL_DUE_DAYS: readonly number[] = Array.from({ length: 31 }, (_, i) => i + 1);
