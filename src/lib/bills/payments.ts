/**
 * Paying and un-paying a bill for a month, written against whichever Supabase client
 * the caller holds: the web's server actions pass the cookie-based one, and the mobile
 * app's API routes pass one acting as the Bearer-token user. RLS applies to both, so
 * every query here stays inside the signed-in user's rows. Callers revalidate.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { isFeatureEnabledInMode } from "@/lib/constants/app-mode";
import { appModeFromPreferencesJson } from "@/lib/user-preferences";
import { roundMoney } from "@/lib/planned-expenses/carry-over";
import { billMonthAmount, parseActualAmount } from "@/lib/shared/bill-amount";

/**
 * A bill's actual amount for one month, or null when that month uses the bill's
 * original amount. Takes any client, so the grantee path can pass the service-role one.
 */
export async function loadBillActualAmount(
  supabase: SupabaseClient,
  profileId: string,
  billId: string,
  month: string,
): Promise<number | null> {
  const { data } = await supabase
    .from("bill_actual_amounts")
    .select("amount")
    .eq("bill_id", billId)
    .eq("profile_id", profileId)
    .eq("month", month)
    .maybeSingle();
  return parseActualAmount(data?.amount);
}

/**
 * Sets a bill's actual amount for one month, or clears it with null so the month
 * asks for the bill's original amount again. The caller has checked the bill is the
 * profile's; RLS checks it again.
 */
export async function saveBillActualAmount(
  supabase: SupabaseClient,
  profileId: string,
  billId: string,
  month: string,
  amount: number | null,
): Promise<{ error?: string }> {
  if (!/^\d{4}-\d{2}$/.test(month)) return { error: "invalid_month" };
  const value = parseActualAmount(amount);
  const { error } =
    value == null
      ? await supabase
          .from("bill_actual_amounts")
          .delete()
          .eq("bill_id", billId)
          .eq("profile_id", profileId)
          .eq("month", month)
      : await supabase
          .from("bill_actual_amounts")
          .upsert(
            { bill_id: billId, profile_id: profileId, month, amount: roundMoney(value) },
            { onConflict: "bill_id,month" },
          );
  return error ? { error: error.message } : {};
}

/**
 * The bill form's actual amount, for the web form and the mobile app's route: sets or
 * clears a bill's actual amount for one month. The actual amount replaces the original
 * one, never adds to it, so a month that was already paid in full stays paid in full:
 * its payment (and the account transaction behind it) moves to the new amount instead
 * of being counted toward it. A part payment is left as it is. If the linked account
 * cannot cover a rise, the payment stays and the month shows the rest still to pay.
 *
 * `originalBefore` is the bill's original amount before this save, when the same save
 * changed it, so "paid in full" is judged against what the month asked for until now.
 */
export async function setBillActualAmountAs(
  supabase: SupabaseClient,
  userId: string,
  profileId: string,
  billId: string,
  month: string,
  amount: number | null,
  originalBefore?: number,
): Promise<{ error?: string; paymentMoved?: boolean }> {
  if (!/^\d{4}-\d{2}$/.test(month)) return { error: "invalid_month" };
  const next = parseActualAmount(amount);

  const [{ data: bill }, carry, previousActual, { data: payment }] = await Promise.all([
    supabase.from("bills").select("amount").eq("id", billId).eq("profile_id", profileId).maybeSingle(),
    loadBillCarryState(supabase, profileId, billId, month),
    loadBillActualAmount(supabase, profileId, billId, month),
    supabase
      .from("bill_payments")
      .select("amount_paid, status")
      .eq("bill_id", billId)
      .eq("profile_id", profileId)
      .eq("paid_month", month)
      .maybeSingle(),
  ]);
  if (!bill) return { error: "bill_not_found" };

  const unchanged =
    next == null ? previousActual == null : previousActual != null && roundMoney(next) === roundMoney(previousActual);
  if (unchanged) return {};

  const saved = await saveBillActualAmount(supabase, profileId, billId, month, next);
  if (saved.error) return saved;

  const previousDue = roundMoney(
    billMonthAmount(originalBefore ?? bill.amount, previousActual) + carry.carriedIn,
  );
  const paidInFull =
    !carry.carriedOut &&
    payment != null &&
    (payment.status ?? "paid") === "paid" &&
    roundMoney(Number(payment.amount_paid ?? 0)) >= previousDue;
  if (!paidInFull) return {};

  // Pays the month's new full amount: an existing payment moves by the difference.
  const res = await markBillPaidAs(supabase, userId, billId, month);
  return { paymentMoved: !res.error };
}

/**
 * A bill's carry-over state for one month: what was carried into it (added to the
 * bill's amount) and whether it was carried out of it (the bill is skipped there).
 * Takes any client, so the grantee path can call it with the service-role one.
 */
export async function loadBillCarryState(
  supabase: SupabaseClient,
  profileId: string,
  billId: string,
  month: string,
): Promise<{ carriedIn: number; carriedOut: boolean }> {
  const { data } = await supabase
    .from("bill_carryovers")
    .select("from_month, to_month, amount")
    .eq("bill_id", billId)
    .eq("profile_id", profileId)
    .or(`from_month.eq.${month},to_month.eq.${month}`);
  let carriedIn = 0;
  let carriedOut = false;
  for (const row of data ?? []) {
    if (row.to_month === month) carriedIn += Number(row.amount ?? 0);
    if (row.from_month === month) carriedOut = true;
  }
  return { carriedIn: roundMoney(carriedIn), carriedOut };
}

export type ToggleBillPaymentResult = {
  error?: string;
  paid?: boolean;
  /** Total amount_paid on the bill_payments row after the operation. 0 when unmarked. */
  amountPaid?: number;
  /** Set when the operation failed because the linked account does not have enough balance for the delta. */
  insufficientBalance?: { accountId: string; available: number; required: number };
};

/**
 * Compute available balance for an account = starting_balance + sum(account_transactions.amount).
 * Returns null if the account doesn't exist / isn't owned by the profile.
 */
export async function getAccountAvailableBalance(
  supabase: SupabaseClient,
  profileId: string,
  accountId: string,
): Promise<number | null> {
  const [{ data: account }, { data: txRows }] = await Promise.all([
    supabase
      .from("accounts")
      .select("starting_balance")
      .eq("id", accountId)
      .eq("profile_id", profileId)
      .maybeSingle(),
    supabase
      .from("account_transactions")
      .select("amount")
      .eq("account_id", accountId)
      .eq("profile_id", profileId),
  ]);
  if (!account) return null;
  return (
    Number(account.starting_balance ?? 0) +
    (txRows ?? []).reduce((s, r) => s + Number(r.amount), 0)
  );
}

/**
 * Mark a bill as paid (fully or partially) for the given month.
 * - If `amount` is omitted, defaults to the bill's full amount for that month:
 *   its usual amount plus anything carried into the month.
 * - Refuses a month the bill was carried out of: its balance already moved on.
 * - If a payment row already exists, this updates it to the new absolute amount
 *   and adjusts the linked account_transaction/expense_entry by the delta. The
 *   insufficient-funds guard checks the delta (not the absolute amount), so
 *   reducing a partial payment never fails for lack of balance.
 * - Rejects amount <= 0.
 */
export async function markBillPaidAs(
  supabase: SupabaseClient,
  userId: string,
  billId: string,
  paidMonth: string,
  amount?: number,
): Promise<ToggleBillPaymentResult> {
  if (!/^\d{4}-\d{2}$/.test(paidMonth)) return { error: "invalid_month" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, user_preferences")
    .eq("user_id", userId)
    .single();
  if (!profile) return { error: "no_profile" };

  // `useAppMode()` is a client hook and cannot be reached from a server action, so
  // read the stored preference directly. Absent/NULL preferences normalize to "full".
  const accountsEnabled = isFeatureEnabledInMode(
    appModeFromPreferencesJson(profile.user_preferences),
    "accounts",
  );

  const [{ data: bill, error: billErr }, carry, actualAmount] = await Promise.all([
    supabase
      .from("bills")
      .select("id, amount, account_id, category_id, note")
      .eq("id", billId)
      .eq("profile_id", profile.id)
      .single(),
    loadBillCarryState(supabase, profile.id, billId, paidMonth),
    loadBillActualAmount(supabase, profile.id, billId, paidMonth),
  ]);
  if (billErr || !bill) return { error: "bill_not_found" };
  if (carry.carriedOut) return { error: "carried_over" };

  // The month's actual amount when it has one, otherwise the bill's original amount.
  const billAmount = roundMoney(billMonthAmount(bill.amount, actualAmount) + carry.carriedIn);
  const newAmount = amount == null ? billAmount : Number(amount);
  if (!Number.isFinite(newAmount) || newAmount <= 0) return { error: "invalid_amount" };

  // A mode without the "accounts" feature switches cashflow tracking off entirely, so
  // the linked account is ignored: no balance check AND no ledger row. Writing
  // outflow-only rows in a mode that records no income would fabricate a balance that
  // is wrong the moment Full cashflow returns. It is also the only variant that is safe
  // against a dangling bills.account_id (migration 053 dropped that FK while
  // account_transactions.account_id still references accounts) — skipping just the
  // balance comparison would push the dangling id into the insert and raise a raw FK
  // error in the one mode with no accounts UI to repair it.
  // `bills.account_id` itself is never modified, so switching back restores the link.
  const accountId = accountsEnabled ? ((bill.account_id as string | null) ?? null) : null;

  const { data: existing } = await supabase
    .from("bill_payments")
    .select("id, amount_paid, status")
    .eq("bill_id", billId)
    .eq("profile_id", profile.id)
    .eq("paid_month", paidMonth)
    .maybeSingle();

  // A 'failed' row holds amount_paid=0 and represents a tried-but-not-paid
  // auto-debit. For paid-flow math it behaves like no row: the full newAmount
  // is debited and the row's status flips to 'paid'.
  const previousStatus = (existing?.status as string | undefined) ?? "paid";
  const previousAmount =
    existing && previousStatus === "paid" ? Number(existing.amount_paid) : 0;
  const delta = newAmount - previousAmount;

  // Insufficient-funds guard: only when balance actually needs to go down (delta > 0).
  if (accountId && delta > 0) {
    const balance = await getAccountAvailableBalance(supabase, profile.id, accountId);
    if (balance == null) return { error: "account_not_found" };
    if (balance < delta) {
      return {
        error: "insufficient_balance",
        insufficientBalance: { accountId, available: balance, required: delta },
      };
    }
  }

  const description = (bill.note as string | null)?.trim() || "Bill";
  const occurredAt = new Date().toISOString();

  if (existing) {
    // UPDATE path: adjust the row + linked side-rows. Also clears any
    // 'failed' status carried over from a prior auto-debit attempt.
    const { error: updErr } = await supabase
      .from("bill_payments")
      .update({
        amount_paid: newAmount,
        status: "paid",
        failure_reason: null,
        // A row that was not already paid (a failed auto-debit) is being paid now, so
        // its settled clock starts today. An existing paid row keeps its original date.
        ...(previousStatus === "paid" ? {} : { paid_at: occurredAt }),
      })
      .eq("id", existing.id);
    if (updErr) return { error: updErr.message };

    if (accountId) {
      if (previousStatus === "failed") {
        // No prior account_transaction exists for a failed row — insert a
        // fresh one rather than updating.
        const { error: txErr } = await supabase.from("account_transactions").insert({
          profile_id: profile.id,
          account_id: accountId,
          type: "expense",
          amount: -Math.abs(newAmount),
          description,
          occurred_at: occurredAt,
          bill_payment_id: existing.id,
        });
        if (txErr) {
          await supabase
            .from("bill_payments")
            .update({ amount_paid: 0, status: "failed" })
            .eq("id", existing.id);
          return { error: txErr.message };
        }
      } else {
        // Keep the linked account_transaction in sync with the new absolute amount.
        const { error: txErr } = await supabase
          .from("account_transactions")
          .update({ amount: -Math.abs(newAmount), description, occurred_at: occurredAt })
          .eq("bill_payment_id", existing.id)
          .eq("profile_id", profile.id);
        if (txErr) {
          await supabase
            .from("bill_payments")
            .update({ amount_paid: previousAmount })
            .eq("id", existing.id);
          return { error: txErr.message };
        }
      }
    }

    return { paid: true, amountPaid: newAmount };
  }

  // INSERT path: brand-new payment row + linked side-rows.
  const { data: payment, error: payErr } = await supabase
    .from("bill_payments")
    .insert({
      bill_id: billId,
      profile_id: profile.id,
      paid_month: paidMonth,
      amount_paid: newAmount,
    })
    .select("id")
    .single();
  if (payErr || !payment) return { error: payErr?.message ?? "could_not_mark_paid" };

  if (accountId) {
    const { error: txErr } = await supabase.from("account_transactions").insert({
      profile_id: profile.id,
      account_id: accountId,
      type: "expense",
      amount: -Math.abs(newAmount),
      description,
      occurred_at: occurredAt,
      bill_payment_id: payment.id,
    });

    if (txErr) {
      await supabase.from("bill_payments").delete().eq("id", payment.id);
      return { error: txErr.message };
    }
  }

  return { paid: true, amountPaid: newAmount };
}

/** Remove a payment row (and its linked account_transaction via cascade). */
export async function unmarkBillPaidAs(
  supabase: SupabaseClient,
  userId: string,
  billId: string,
  paidMonth: string,
): Promise<ToggleBillPaymentResult> {
  if (!/^\d{4}-\d{2}$/.test(paidMonth)) return { error: "invalid_month" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userId)
    .single();
  if (!profile) return { error: "no_profile" };

  const [{ data: existing }, carry] = await Promise.all([
    supabase
      .from("bill_payments")
      .select("id")
      .eq("bill_id", billId)
      .eq("profile_id", profile.id)
      .eq("paid_month", paidMonth)
      .maybeSingle(),
    loadBillCarryState(supabase, profile.id, billId, paidMonth),
  ]);

  if (!existing) return { paid: false, amountPaid: 0 };
  // The carried amount was sized against this payment; removing it would lose money.
  if (carry.carriedOut) return { error: "carried_over" };

  // Cascading FK on bill_payment_id removes the linked account_transaction.
  await supabase.from("bill_payments").delete().eq("id", existing.id);
  return { paid: false, amountPaid: 0 };
}
