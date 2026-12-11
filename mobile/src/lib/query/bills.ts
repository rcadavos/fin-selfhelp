import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { loadBill, loadBillActualAmount, loadBillsMonth } from "@/lib/api/bills";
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

/** A bill's actual amount in one month, for its edit screen. */
export const billActualAmountQueryOptions = (id: string, month: string) =>
  queryOptions({
    queryKey: queryKeys.billActualAmount(id, month),
    queryFn: () => loadBillActualAmount(id, month),
  });

/** Refetches every cached month of bills and every cached bill. */
export function refetchBillQueries(queryClient: QueryClient) {
  return queryClient.refetchQueries({ queryKey: queryKeys.bills() });
}

/**
 * After a bill or a payment changes: every month of bills, the account balances a
 * payment moves, and the dashboard's spending, which counts bills paid.
 */
export function invalidateAfterBillChange(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.bills() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.accounts() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.spending() }),
  ]);
}
