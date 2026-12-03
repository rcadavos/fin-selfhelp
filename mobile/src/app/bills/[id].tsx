import { useSuspenseQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Suspense } from "react";
import { Text } from "react-native";

import { BillForm, BillFormSkeleton } from "@/components/bills/bill-form";
import { Screen } from "@/components/app/screen";
import { Card } from "@/components/ui/card";
import { billQueryOptions } from "@/lib/query/bills";

export { RouteErrorBoundary as ErrorBoundary } from "@/components/app/route-error-boundary";

export default function EditBillScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <Screen title="Edit bill" back>
      <Suspense fallback={<BillFormSkeleton />}>
        <EditBillContent id={String(id)} />
      </Suspense>
    </Screen>
  );
}

function EditBillContent({ id }: { id: string }) {
  const { data: bill } = useSuspenseQuery(billQueryOptions(id));

  if (!bill) {
    return (
      <Card className="gap-2 p-6">
        <Text className="text-base font-semibold text-foreground">This bill is no longer here</Text>
        <Text className="text-sm text-muted-foreground">It may have been deleted on the web.</Text>
      </Card>
    );
  }
  // Keyed by id so opening another bill starts the form afresh.
  return <BillForm key={bill.id} bill={bill} />;
}
