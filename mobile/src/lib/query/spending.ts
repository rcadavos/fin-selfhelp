import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { loadMonthSpending } from "@/lib/api/spending";
import { queryKeys } from "@/lib/query/keys";

/** A month's bills paid and expenses, for the dashboard's "Spent this month". */
export const monthSpendingQueryOptions = (month: string) =>
  queryOptions({
    queryKey: queryKeys.spendingMonth(month),
    queryFn: () => loadMonthSpending(month),
  });

/** Refetches every cached month of spending. */
export function refetchSpendingQueries(queryClient: QueryClient) {
  return queryClient.refetchQueries({ queryKey: queryKeys.spending() });
}
