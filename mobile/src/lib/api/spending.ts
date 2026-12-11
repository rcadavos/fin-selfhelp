import { billsPaidInMonth, expensesInMonth, type MonthSpending, type SpendingBill } from "@shared/month-spending";
import { roundToCents } from "@shared/number-format";

import { getProfileId } from "@/lib/api/profile";
import { supabase } from "@/lib/supabase";
import { shiftMonth } from "@/lib/utils/month";

/**
 * A month's spending, counted the way the web's dashboard counts it (`getMonthlyBreakdown`
 * in `src/actions/expense-payments.ts`, through the same `@shared/month-spending` rules):
 * every non-savings expense entry made that month, plus the payments recorded for the
 * month on non-savings bills due that month.
 */
export async function loadMonthSpending(month: string): Promise<MonthSpending> {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Invalid month.");
  const profileId = await getProfileId();
  if (!profileId) return { expenses: 0, billsPaid: 0 };

  const [entries, bills, payments] = await Promise.all([
    // The web files an entry under the UTC month of its `created_at`, so the range is in UTC too.
    supabase
      .from("expense_entries")
      .select("amount, category_id, created_at")
      .eq("profile_id", profileId)
      .gte("created_at", `${month}-01T00:00:00Z`)
      .lt("created_at", `${shiftMonth(month, 1)}-01T00:00:00Z`),
    supabase
      .from("bills")
      .select("id, category_id, billing_period, due_month, created_at, end_date")
      .eq("profile_id", profileId),
    supabase
      .from("bill_payments")
      .select("bill_id, paid_month, amount_paid")
      .eq("profile_id", profileId)
      .eq("paid_month", month),
  ]);
  if (entries.error) throw new Error(entries.error.message);
  if (bills.error) throw new Error(bills.error.message);
  if (payments.error) throw new Error(payments.error.message);

  const billById = new Map<string, SpendingBill>((bills.data ?? []).map((b) => [String(b.id), b]));
  return {
    expenses: roundToCents(expensesInMonth(entries.data ?? [], month)),
    billsPaid: roundToCents(billsPaidInMonth(payments.data ?? [], billById, month)),
  };
}
