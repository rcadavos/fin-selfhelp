import { Text, View } from "react-native";

import { formatCurrency } from "@shared/number-format";

import { Skeleton } from "@/components/ui/skeleton";
import type { BillsSummary } from "@/lib/utils/bills";

/**
 * The month in one figure: what is left to pay, with a bar and the amount of how much
 * is paid, like the web dashboard's "Bills left to pay this month".
 */
export function BillsSummaryCard({ summary, currency }: { summary: BillsSummary; currency: string }) {
  const share = summary.total > 0 ? Math.min(1, summary.paid / summary.total) : 1;
  const stillToDo = summary.count - summary.closedCount;

  return (
    <View className="gap-2 rounded-lg bg-panel p-5">
      <Text className="text-xs font-semibold uppercase tracking-wider text-panel-muted">Left to pay</Text>
      <Text
        className="text-4xl font-bold tracking-tight text-panel-foreground"
        style={{ fontVariant: ["tabular-nums"] }}
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {formatCurrency(summary.left, currency)}
      </Text>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Paid so far"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
        className="h-1.5 overflow-hidden rounded-full bg-panel-muted/30"
      >
        <View className="h-full rounded-full bg-panel-accent" style={{ width: `${share * 100}%` }} />
      </View>
      <Text className="text-sm text-panel-muted" style={{ fontVariant: ["tabular-nums"] }}>
        <Text className="font-semibold text-panel-foreground">{formatCurrency(summary.paid, currency)}</Text>
        {` of ${formatCurrency(summary.total, currency)} paid`}
      </Text>
      <Text className="text-xs text-panel-muted">
        {`${summary.closedCount} of ${summary.count} ${summary.count === 1 ? "bill" : "bills"} done • ${
          stillToDo === 0 ? "all done" : `${stillToDo} still to pay`
        }`}
      </Text>
    </View>
  );
}

export function BillsSummaryCardSkeleton() {
  return (
    <View className="gap-3 rounded-lg bg-panel p-5">
      <Skeleton className="h-3 w-24 bg-panel-muted/30" />
      <Skeleton className="h-9 w-48 bg-panel-muted/30" />
      <Skeleton className="h-1.5 w-full bg-panel-muted/30" />
      <Skeleton className="h-4 w-44 bg-panel-muted/30" />
      <Skeleton className="h-3 w-40 bg-panel-muted/30" />
    </View>
  );
}
