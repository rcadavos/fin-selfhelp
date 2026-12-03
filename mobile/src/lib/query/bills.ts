import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { loadBill, loadBillsMonth } from "@/lib/api/bills";
import { queryKeys } from "@/lib/query/keys";

export const billsMonthQueryOptions = (month: string) =>
  queryOptions({
    queryKey: queryKeys.billsMonth(month),
    queryFn: () => loadBillsMonth(month),
  });

export const billQueryOptions = (id: string) =>
  queryOptions({
    queryKey: queryKeys.bill(id),
    queryFn: () => loadBill(id),
  });

/** Refetches every cached month of bills and every cached bill. */
export function refetchBillQueries(queryClient: QueryClient) {
  return queryClient.refetchQueries({ queryKey: queryKeys.bills() });
}

/**
 * After a bill or a payment changes: every month of bills, plus the account balances a
 * payment moves.
 */
export function invalidateAfterBillChange(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.bills() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.accounts() }),
  ]);
}
