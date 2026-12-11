import {
  billDueDateInMonth,
  dueDayForStorage,
  dueMonthForStorage,
  isBillDueInPaidMonth,
  normalizeBillingPeriod,
  type BillingPeriod,
} from "@shared/billing-period";
import { billMonthAmount, parseActualAmount } from "@shared/bill-amount";
import { DEFAULT_NUMBER_FORMAT_PREFS, roundToCents } from "@shared/number-format";

import { getProfileId } from "@/lib/api/profile";
import { postWebApi, type WebApiResult } from "@/lib/api/web";
import { WEB_API_ROUTES } from "@/lib/constants/app";
import { DEFAULT_BILL_CATEGORY_ID } from "@/lib/constants/bills";
import { supabase } from "@/lib/supabase";

// Mobile counterparts of the web's bill actions in `src/actions/bills.ts`. Reads and the
// bill's own fields go straight to Supabase (RLS keeps them to the user's rows). Paying
// moves money in a linked account, so it goes through the web's API routes, which run
// the same code as the web's Mark paid.

export type Bill = {
  id: string;
  name: string;
  amount: number;
  /** Stored as `1970-01-DD`: only the day of the month counts. */
  due_date: string;
  billing_period: BillingPeriod;
  /** Yearly: the month (1–12) it is due. Semi-annual: the first of its two months (1–6). */
  due_month: number | null;
  is_auto_debit: boolean;
};

const BILL_SELECT = "id, note, amount, due_date, billing_period, due_month, is_auto_debit";

function mapBill(row: Record<string, unknown>): Bill {
  return {
    id: String(row.id),
    name: String(row.note ?? "").trim() || "Bill",
    amount: Number(row.amount ?? 0),
    due_date: String(row.due_date ?? ""),
    billing_period: normalizeBillingPeriod(row.billing_period),
    due_month: row.due_month != null ? Number(row.due_month) : null,
    is_auto_debit: Boolean(row.is_auto_debit),
  };
}

/** One bill in one month: what it asks for and what has happened to it. */
export type BillMonthItem = {
  bill: Bill;
  /** Its due date inside the month, or null when it is not due that month. */
  due: Date | null;
  /** Its amount (the month's actual amount, when it has one) plus anything carried in from the month before. */
  amountDue: number;
  /** What the bill actually came to this month, in place of its original amount, or null when it has none. */
  actualAmount: number | null;
  amountPaid: number;
  /** The month this one's balance was carried to; the bill is skipped this month. */
  carriedTo: string | null;
  /** Auto-debit tried and failed this month. */
  failed: boolean;
};

export type BillsMonth = {
  month: string;
  /** The currency chosen in Settings on the web. */
  currency: string;
  items: BillMonthItem[];
};

function preferredCurrency(preferences: unknown): string {
  const raw = (preferences as { currency?: unknown } | null)?.currency;
  return typeof raw === "string" && /^[A-Z]{3}$/i.test(raw)
    ? raw.toUpperCase()
    : DEFAULT_NUMBER_FORMAT_PREFS.currency;
}

/**
 * The month's bills, as the web's Bills page lists them: the ones that fall due that
 * month (a yearly bill only in its month, a semi-annual one in its two), plus any with
 * a payment already recorded for it.
 */
export async function loadBillsMonth(month: string): Promise<BillsMonth> {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Invalid month.");
  const profileId = await getProfileId();
  if (!profileId) return { month, currency: DEFAULT_NUMBER_FORMAT_PREFS.currency, items: [] };

  const [bills, payments, carries, actuals, profile] = await Promise.all([
    supabase.from("bills").select(BILL_SELECT).eq("profile_id", profileId).order("created_at", { ascending: true }),
    supabase
      .from("bill_payments")
      .select("bill_id, amount_paid, status")
      .eq("profile_id", profileId)
      .eq("paid_month", month),
    // `month` passed the YYYY-MM check above, so it is safe inside the filter string.
    supabase
      .from("bill_carryovers")
      .select("bill_id, from_month, to_month, amount")
      .eq("profile_id", profileId)
      .or(`from_month.eq.${month},to_month.eq.${month}`),
    // A month can have its own actual amount; it replaces the bill's amount that month.
    supabase.from("bill_actual_amounts").select("bill_id, amount").eq("profile_id", profileId).eq("month", month),
    supabase.from("profiles").select("user_preferences").eq("id", profileId).maybeSingle(),
  ]);
  if (bills.error) throw new Error(bills.error.message);
  if (payments.error) throw new Error(payments.error.message);
  if (carries.error) throw new Error(carries.error.message);
  if (actuals.error) throw new Error(actuals.error.message);

  const paidById = new Map<string, number>();
  const failedIds = new Set<string>();
  for (const p of payments.data ?? []) {
    const id = String(p.bill_id);
    if ((p.status ?? "paid") === "failed") failedIds.add(id);
    else paidById.set(id, Number(p.amount_paid ?? 0));
  }

  const carriedInById = new Map<string, number>();
  const carriedToById = new Map<string, string>();
  for (const c of carries.data ?? []) {
    const id = String(c.bill_id);
    if (c.to_month === month) carriedInById.set(id, (carriedInById.get(id) ?? 0) + Number(c.amount ?? 0));
    if (c.from_month === month) carriedToById.set(id, String(c.to_month));
  }

  const actualById = new Map<string, number>();
  for (const a of actuals.data ?? []) {
    const amount = parseActualAmount(a.amount);
    if (amount != null) actualById.set(String(a.bill_id), amount);
  }

  const items = (bills.data ?? [])
    .map(mapBill)
    .filter((bill) => isBillDueInPaidMonth(bill, month) || paidById.has(bill.id) || failedIds.has(bill.id))
    .map(
      (bill): BillMonthItem => ({
        bill,
        due: billDueDateInMonth(bill, month),
        amountDue: roundToCents(
          billMonthAmount(bill.amount, actualById.get(bill.id)) + (carriedInById.get(bill.id) ?? 0),
        ),
        actualAmount: actualById.get(bill.id) ?? null,
        amountPaid: paidById.get(bill.id) ?? 0,
        carriedTo: carriedToById.get(bill.id) ?? null,
        failed: failedIds.has(bill.id),
      }),
    );

  return { month, currency: preferredCurrency(profile.data?.user_preferences), items };
}

/** One bill for its edit screen, or null when it is gone. */
export async function loadBill(id: string): Promise<Bill | null> {
  const profileId = await getProfileId();
  if (!profileId) return null;
  const { data, error } = await supabase
    .from("bills")
    .select(BILL_SELECT)
    .eq("id", id)
    .eq("profile_id", profileId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapBill(data) : null;
}

/** A bill's actual amount in one month, or null when it has none (the original amount applies). */
export async function loadBillActualAmount(billId: string, month: string): Promise<number | null> {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Invalid month.");
  const profileId = await getProfileId();
  if (!profileId) return null;
  const { data, error } = await supabase
    .from("bill_actual_amounts")
    .select("amount")
    .eq("bill_id", billId)
    .eq("profile_id", profileId)
    .eq("month", month)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return parseActualAmount(data?.amount);
}

/** What the app's bill form edits. Reminders, the account and auto-debit stay as they are. */
export type BillInput = {
  name: string;
  amount: number;
  dueDay: number;
  billingPeriod: BillingPeriod;
  /** Yearly: the month it is due. Semi-annual: either of its two months. Ignored otherwise. */
  dueMonth: number;
};

function billFields(input: BillInput) {
  return {
    note: input.name.trim(),
    amount: input.amount,
    due_date: dueDayForStorage(input.dueDay),
    billing_period: input.billingPeriod,
    due_month: dueMonthForStorage(input.billingPeriod, input.dueMonth),
  };
}

/** One month's actual amount for a bill. A null amount clears it, so the original amount applies again. */
export type BillActualAmountInput = { month: string; amount: number | null };

/** Saves or clears a new bill's actual amount for one month, as the web's `saveBillActualAmount` does. */
async function saveActualAmount(profileId: string, billId: string, actual: BillActualAmountInput): Promise<void> {
  if (!/^\d{4}-\d{2}$/.test(actual.month)) throw new Error("Invalid month.");
  const amount = parseActualAmount(actual.amount);
  const { error } =
    amount == null
      ? await supabase
          .from("bill_actual_amounts")
          .delete()
          .eq("bill_id", billId)
          .eq("profile_id", profileId)
          .eq("month", actual.month)
      : await supabase
          .from("bill_actual_amounts")
          .upsert(
            { bill_id: billId, profile_id: profileId, month: actual.month, amount: roundToCents(amount) },
            { onConflict: "bill_id,month" },
          );
  if (error) throw new Error(error.message);
}

/**
 * Adds a bill, or updates the fields the form shows on an existing one, plus its actual
 * amount for one month when `actual` is given. On an existing bill the actual amount goes
 * through the web, which moves the payment of a month already paid in full to it.
 */
export async function saveBill(input: BillInput, id?: string, actual?: BillActualAmountInput): Promise<void> {
  const profileId = await getProfileId();
  if (!profileId) throw new Error("Your profile could not be found.");

  if (id) {
    // What the month asked for until now, so the web can tell whether it was paid in full.
    const before = actual
      ? await supabase.from("bills").select("amount").eq("id", id).eq("profile_id", profileId).maybeSingle()
      : null;
    if (before?.error) throw new Error(before.error.message);

    const { error } = await supabase.from("bills").update(billFields(input)).eq("id", id).eq("profile_id", profileId);
    if (error) throw new Error(error.message);
    if (!actual) return;

    const result = await postWebApi<{ paymentMoved: boolean }>(WEB_API_ROUTES.billActualAmount, {
      accessToken: await accessToken(),
      body: {
        billId: id,
        month: actual.month,
        amount: parseActualAmount(actual.amount),
        originalBefore: before?.data ? Number(before.data.amount) : undefined,
      },
    });
    if (!result.ok) throw new Error(result.error);
    return;
  }

  const { data, error } = await supabase
    .from("bills")
    .insert({ ...billFields(input), profile_id: profileId, category_id: DEFAULT_BILL_CATEGORY_ID })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  if (actual?.amount == null) return;
  try {
    await saveActualAmount(profileId, String(data.id), actual);
  } catch (e) {
    // Take the new bill back out, so trying again does not add it twice.
    await supabase.from("bills").delete().eq("id", data.id).eq("profile_id", profileId);
    throw e;
  }
}

/** Deletes a bill. Its payments, and the account transactions they made, go with it. */
export async function deleteBill(id: string): Promise<void> {
  const profileId = await getProfileId();
  if (!profileId) throw new Error("Your profile could not be found.");
  const { error } = await supabase.from("bills").delete().eq("id", id).eq("profile_id", profileId);
  if (error) throw new Error(error.message);
}

async function accessToken(): Promise<string | undefined> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

type PaymentResult = { paid: boolean; amountPaid: number };

/** Pays the month's full amount, or the rest of it after a part payment. */
export async function markBillPaid(billId: string, month: string): Promise<WebApiResult<PaymentResult>> {
  return postWebApi<PaymentResult>(WEB_API_ROUTES.billMarkPaid, {
    accessToken: await accessToken(),
    body: { billId, month },
  });
}

/** Removes the month's payment, putting the money back in the linked account. */
export async function markBillUnpaid(billId: string, month: string): Promise<WebApiResult<PaymentResult>> {
  return postWebApi<PaymentResult>(WEB_API_ROUTES.billMarkUnpaid, {
    accessToken: await accessToken(),
    body: { billId, month },
  });
}
