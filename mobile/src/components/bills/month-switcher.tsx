import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { useThemeColors } from "@/hooks/use-theme";
import { BILL_MONTHS_AHEAD, BILL_MONTHS_BACK } from "@/lib/constants/bills";
import { monthKey, monthTitle, monthsBetween, shiftMonth } from "@/lib/utils/month";
import { cn } from "@/lib/utils/cn";

/** ‹ December 2026 › — steps the Bills screen a month at a time, within a year either way. */
export function MonthSwitcher({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  const colors = useThemeColors();
  const offset = monthsBetween(monthKey(), month);
  const canGoBack = offset > -BILL_MONTHS_BACK;
  const canGoForward = offset < BILL_MONTHS_AHEAD;

  const arrow = (direction: -1 | 1, enabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direction < 0 ? "Previous month" : "Next month"}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      hitSlop={8}
      onPress={() => onChange(shiftMonth(month, direction))}
      className={cn(
        "h-11 w-11 items-center justify-center rounded-lg border border-hairline-strong bg-card active:opacity-70",
        !enabled && "opacity-40",
      )}
    >
      {direction < 0 ? (
        <ChevronLeft color={colors.foreground} size={20} />
      ) : (
        <ChevronRight color={colors.foreground} size={20} />
      )}
    </Pressable>
  );

  return (
    <View className="flex-row items-center justify-between gap-3">
      {arrow(-1, canGoBack)}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${monthTitle(month)}. Go to this month`}
        disabled={offset === 0}
        onPress={() => onChange(monthKey())}
        className="flex-1 items-center gap-0.5"
      >
        <Text className="text-lg font-semibold text-foreground">{monthTitle(month)}</Text>
        {offset !== 0 ? <Text className="text-xs font-medium text-primary">Back to this month</Text> : null}
      </Pressable>
      {arrow(1, canGoForward)}
    </View>
  );
}
