import { useSuspenseQueries } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Suspense } from "react";
import { Text } from "react-native";

import { BillForm, BillFormSkeleton } from "@/components/bills/bill-form";
import { Screen } from "@/components/app/screen";
import { Card } from "@/components/ui/card";
import { billActualAmountQueryOptions, billQueryOptions } from "@/lib/query/bills";
import { monthFromParam } from "@/lib/utils/month";

export { RouteErrorBoundary as ErrorBoundary } from "@/components/app/route-error-boundary";

export default function EditBillScreen() {
  // `month` is the month Bills was showing: the form's actual amount is that month's.
  const { id, month } = useLocalSearchParams<{ id: string; month?: string }>();

  return (
    <Screen title="Edit bill" back>
      <Suspense fallback={<BillFormSkeleton />}>
        <EditBillContent id={String(id)} month={monthFromParam(month)} />
      </Suspense>
    </Screen>
  );
}

function EditBillContent({ id, month }: { id: string; month: string }) {
  const [{ data: bill }, { data: actualAmount }] = useSuspenseQueries({
    queries: [billQueryOptions(id), billActualAmountQueryOptions(id, month)],
  });

  if (!bill) {
    return (
      <Card className="gap-2 p-6">
        <Text className="text-base font-semibold text-foreground">This bill is no longer here</Text>
        <Text className="text-sm text-muted-foreground">It may have been deleted on the web.</Text>
      </Card>
    );
  }
  // Keyed by id so opening another bill starts the form afresh.
  return <BillForm key={bill.id} bill={bill} month={month} actualAmount={actualAmount} />;
}
