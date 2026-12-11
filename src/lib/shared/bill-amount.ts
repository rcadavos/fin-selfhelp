/**
 * A bill's amount in one month. A bill keeps the amount it was set up with (its
 * original amount), and any month can have its own actual amount: what the bill
 * really came to that month (a smaller electricity bill, a discount, a new rate).
 * In a month with one, it replaces the original everywhere money is counted; every
 * other month keeps the original. A balance carried in is added on top either way.
 *
 * Shared by the web app and the mobile app (`mobile/`), so it stays dependency-free
 * with relative imports only (see `number-format.ts`).
 */

/** A stored or typed actual amount, or null when there is none. Zero, negatives and junk count as none. */
export function parseActualAmount(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** What a bill asks for in a month before anything carried in: that month's actual amount, or its original amount. */
export function billMonthAmount(originalAmount: unknown, actualAmount: unknown): number {
  return parseActualAmount(actualAmount) ?? Number(originalAmount ?? 0);
}
