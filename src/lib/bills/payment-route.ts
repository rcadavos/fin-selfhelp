import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  markBillPaidAs,
  unmarkBillPaidAs,
  type ToggleBillPaymentResult,
} from "@/lib/bills/payments";
import { getBearerSession } from "@/lib/supabase/bearer";
import { BILL_PAYMENT_GENERIC_ERROR } from "@/lib/constants/bills";
import { BILL_CARRY_OVER_ERRORS, BILL_PAYMENT_EDIT_ERRORS } from "@/lib/constants/planned-expenses";
import { formatCurrency } from "@/lib/shared/number-format";

/** A failed pay or un-pay, in words the mobile app can show as they are. */
async function billPaymentErrorMessage(
  supabase: SupabaseClient,
  res: ToggleBillPaymentResult,
): Promise<string> {
  const info = res.insufficientBalance;
  if (res.error === "insufficient_balance" && info) {
    const { data: account } = await supabase
      .from("accounts")
      .select("account_alias, currency")
      .eq("id", info.accountId)
      .maybeSingle();
    const alias = (account?.account_alias as string | undefined)?.trim() || "This account";
    const currency = (account?.currency as string | undefined) ?? undefined;
    return `${alias} has ${formatCurrency(info.available, currency)} available, but this payment needs ${formatCurrency(info.required, currency)}.`;
  }
  const code = res.error ?? "";
  return BILL_PAYMENT_EDIT_ERRORS[code] ?? BILL_CARRY_OVER_ERRORS[code] ?? BILL_PAYMENT_GENERIC_ERROR;
}

/**
 * The mobile app's Mark paid and Undo: the same rules as the web's `markBillPaid` and
 * `unmarkBillPaid`, run as the Bearer-token user. Body: `{ billId, month }`, where
 * `month` is YYYY-MM. Pays the month's full amount (anything carried in included).
 */
export async function handleBillPaymentRequest(
  request: Request,
  action: "pay" | "unpay",
): Promise<NextResponse> {
  const session = await getBearerSession(request);
  if (!session) return NextResponse.json({ error: "Not signed in.", restart: true }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { billId?: unknown; month?: unknown } | null;
  const billId = typeof body?.billId === "string" ? body.billId : "";
  const month = typeof body?.month === "string" ? body.month : "";
  if (!billId) return NextResponse.json({ error: BILL_PAYMENT_EDIT_ERRORS.bill_not_found }, { status: 400 });

  const { supabase, user } = session;
  const res =
    action === "pay"
      ? await markBillPaidAs(supabase, user.id, billId, month)
      : await unmarkBillPaidAs(supabase, user.id, billId, month);
  if (res.error) {
    return NextResponse.json(
      { error: await billPaymentErrorMessage(supabase, res), code: res.error },
      { status: 400 },
    );
  }

  revalidatePath("/dashboard/bills");
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard/expenses");
  return NextResponse.json({ paid: res.paid ?? false, amountPaid: res.amountPaid ?? 0 });
}
