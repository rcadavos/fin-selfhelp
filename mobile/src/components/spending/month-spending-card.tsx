import { Text, View } from "react-native";

import type { MonthSpendingSummary } from "@shared/month-spending";
import { formatCurrency } from "@shared/number-format";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type Part = { label: string; value: number };

function SpendingFigure({
  label,
  amount,
  parts,
  currency,
}: {
  label: string;
  amount: number;
  parts: Part[];
  currency: string;
}) {
  const partsText = parts.map((p) => `${p.label} ${formatCurrency(p.value, currency)}`).join(" • ");
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${formatCurrency(amount, currency)}. ${partsText.replace(/ • /g, ", ")}`}
      className="gap-1"
    >
      <Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</Text>
      <Text
        className="text-2xl font-bold tracking-tight text-foreground"
        style={{ fontVariant: ["tabular-nums"] }}
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {formatCurrency(amount, currency)}
      </Text>
      <Text className="text-xs text-muted-foreground">{partsText}</Text>
    </View>
  );
}

/**
 * The web dashboard's "Spent this month" and "Total for this month": bills paid plus
 * expenses, and all the month's bills plus expenses.
 */
export function MonthSpendingCard({ summary, currency }: { summary: MonthSpendingSummary; currency: string }) {
  return (
    <Card className="p-5">
      <SpendingFigure
        label="Spent this month"
        amount={summary.spent}
        currency={currency}
        parts={[
          { label: "Bills paid", value: summary.billsPaid },
          { label: "Expenses", value: summary.expenses },
        ]}
      />
      <View className="my-4 h-px bg-border" />
      <SpendingFigure
        label="Total for this month"
        amount={summary.total}
        currency={currency}
        parts={[
          { label: "All bills", value: summary.bills },
          { label: "Expenses", value: summary.expenses },
        ]}
      />
    </Card>
  );
}

export function MonthSpendingCardSkeleton() {
  return (
    <Card className="gap-3 p-5">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-3 w-48" />
      <View className="my-1 h-px bg-border" />
      <Skeleton className="h-3 w-32" />
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-3 w-48" />
    </Card>
  );
}
