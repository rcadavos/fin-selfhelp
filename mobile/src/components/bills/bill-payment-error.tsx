import { Text } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Why the last Mark paid or Undo failed, with OK to dismiss it. */
export function BillPaymentError({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <Card className="gap-3 border-destructive/40 p-4">
      <Text accessibilityRole="alert" className="text-sm text-destructive">
        {message}
      </Text>
      <Button label="OK" variant="outline" onPress={onDismiss} />
    </Card>
  );
}
