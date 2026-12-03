import { handleBillPaymentRequest } from "@/lib/bills/payment-route";

/** Mobile app: removes a month's payment on a bill. Bearer-authenticated; body `{ billId, month }`. */
export async function POST(request: Request) {
  return handleBillPaymentRequest(request, "unpay");
}
