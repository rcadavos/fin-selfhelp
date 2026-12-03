import { handleBillPaymentRequest } from "@/lib/bills/payment-route";

/** Mobile app: marks a bill paid in full for a month. Bearer-authenticated; body `{ billId, month }`. */
export async function POST(request: Request) {
  return handleBillPaymentRequest(request, "pay");
}
