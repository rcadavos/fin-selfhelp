import { Text } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { monthName } from "@/lib/utils/month";

/** A month with nothing due. Quarterly, semi-annual and yearly bills only show in their months. */
export function EmptyBills({ month, onAdd }: { month: string; onAdd: () => void }) {
  return (
    <Card className="items-center gap-3 p-6">
      <Text className="text-base font-semibold text-foreground">{`No bills in ${monthName(month)}`}</Text>
      <Text className="text-center text-sm text-muted-foreground">
        Monthly bills show every month. Quarterly, semi-annual and yearly bills show only in the months they are due.
      </Text>
      <Button label="Add a bill" variant="outline" onPress={onAdd} />
    </Card>
  );
}
