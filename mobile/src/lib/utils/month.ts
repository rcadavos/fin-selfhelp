/** Months as `YYYY-MM` keys, in local time — the same keys the web stores payments under. */

export function monthKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** The `YYYY-MM` month a screen was opened for (a route param), or this month when it has none. */
export function monthFromParam(raw: string | string[] | undefined): string {
  return typeof raw === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : monthKey();
}

/** The month `delta` months after `ym` (negative goes back). */
export function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

/** Whole months from `from` to `to`: positive when `to` is later. */
export function monthsBetween(from: string, to: string): number {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

/** "December 2026" for `2026-12`. */
export function monthTitle(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-PH", { month: "long", year: "numeric" });
}

/** "December" (or "Dec" with `short`) for `2026-12`. */
export function monthName(ym: string, style: "long" | "short" = "long"): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-PH", { month: style });
}

/** "Dec 15" for a date. */
export function shortDate(d: Date): string {
  return d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

/** Today at midnight, so day comparisons ignore the time. */
export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
