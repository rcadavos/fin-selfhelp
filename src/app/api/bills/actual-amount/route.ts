import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { setBillActualAmountAs } from "@/lib/bills/payments";
import { getBearerSession } from "@/lib/supabase/bearer";
import { BILL_PAYMENT_GENERIC_ERROR } from "@/lib/constants/bills";
import { BILL_PAYMENT_EDIT_ERRORS } from "@/lib/constants/planned-expenses";

/**
 * Mobile app: sets or clears a bill's actual amount for one month, by the same rules as
 * the web's bill form (`setBillActualAmountAs`): a month already paid in full has its
 * payment moved to the new amount, which can move money in a linked account, so it runs
 * here rather than in the app. Bearer-authenticated. Body: `{ billId, month, amount,
 * originalBefore? }`: `month` is YYYY-MM, `amount` null clears it, and `originalBefore`
 * is the bill's original amount before the same save changed it.
 */
export async function POST(request: Request) {
  const session = await getBearerSession(request);
  if (!session) return NextResponse.json({ error: "Not signed in.", restart: true }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    billId?: unknown;
    month?: unknown;
    amount?: unknown;
    originalBefore?: unknown;
  } | null;
  const billId = typeof body?.billId === "string" ? body.billId : "";
  const month = typeof body?.month === "string" ? body.month : "";
  if (!billId) return NextResponse.json({ error: BILL_PAYMENT_EDIT_ERRORS.bill_not_found }, { status: 400 });

  let amount: number | null = null;
  if (body?.amount != null) {
    amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: BILL_PAYMENT_EDIT_ERRORS.invalid_amount }, { status: 400 });
    }
  }
  const originalBefore =
    typeof body?.originalBefore === "number" && Number.isFinite(body.originalBefore) ? body.originalBefore : undefined;

  const { supabase, user } = session;
  const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", user.id).maybeSingle();
  if (!profile) return NextResponse.json({ error: "Your profile could not be found." }, { status: 400 });

  const res = await setBillActualAmountAs(supabase, user.id, String(profile.id), billId, month, amount, originalBefore);
  if (res.error) {
    return NextResponse.json(
      { error: BILL_PAYMENT_EDIT_ERRORS[res.error] ?? BILL_PAYMENT_GENERIC_ERROR, code: res.error },
      { status: 400 },
    );
  }

  revalidatePath("/dashboard/bills");
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard/expenses");
  return NextResponse.json({ paymentMoved: Boolean(res.paymentMoved) });
}
