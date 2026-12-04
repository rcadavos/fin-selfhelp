import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { markBillPaid, markBillUnpaid, type BillMonthItem } from "@/lib/api/bills";
import { invalidateAfterBillChange } from "@/lib/query/bills";

/** Mark paid and Undo for a list of bills in `month`, with the row being saved and any error. */
export function useBillPayment(month: string) {
  const queryClient = useQueryClient();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(item: BillMonthItem, action: "pay" | "undo") {
    setError(null);
    setPendingId(item.bill.id);
    const res =
      action === "pay" ? await markBillPaid(item.bill.id, month) : await markBillUnpaid(item.bill.id, month);
    if (res.ok) await invalidateAfterBillChange(queryClient);
    else setError(res.error);
    setPendingId(null);
  }

  return {
    pendingId,
    error,
    clearError: () => setError(null),
    pay: (item: BillMonthItem) => run(item, "pay"),
    undo: (item: BillMonthItem) => run(item, "undo"),
  };
}
