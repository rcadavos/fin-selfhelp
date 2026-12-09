import type { ReactNode } from "react";
import { Text, View } from "react-native";

/** The bottom of a setup step: where the user is in the flow, then the step's buttons. */
export function SetupFooter({ step, total, children }: { step: number; total: number; children: ReactNode }) {
  return (
    <View className="gap-3 pt-1">
      {children}
      <Text className="text-center text-sm text-muted-foreground">{`Step ${step} of ${total}`}</Text>
    </View>
  );
}
