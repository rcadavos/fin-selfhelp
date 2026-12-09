import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useSnackbar } from "@/components/app/snackbar-provider";
import { markBillPaid, markBillUnpaid, type BillMonthItem } from "@/lib/api/bills";
import { invalidateAfterBillChange } from "@/lib/query/bills";

/** Mark paid and Undo for a list of bills in `month`, with the row being saved. Results show as snackbars. */
export function useBillPayment(month: string) {
  const queryClient = useQueryClient();
  const { showError, showSuccess } = useSnackbar();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function run(item: BillMonthItem, action: "pay" | "undo") {
    setPendingId(item.bill.id);
    const res =
      action === "pay" ? await markBillPaid(item.bill.id, month) : await markBillUnpaid(item.bill.id, month);
    if (res.ok) {
      await invalidateAfterBillChange(queryClient);
      // As on the web, Undo needs no message: the row going back to unpaid says it.
      if (action === "pay") showSuccess(`${item.bill.name} is marked as paid.`);
    } else {
      showError(res.error);
    }
    setPendingId(null);
  }

  return {
    pendingId,
    pay: (item: BillMonthItem) => run(item, "pay"),
    undo: (item: BillMonthItem) => run(item, "undo"),
  };
}
