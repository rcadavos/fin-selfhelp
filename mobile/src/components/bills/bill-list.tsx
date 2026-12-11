import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { BILLING_PERIOD_LABELS } from "@shared/billing-period";
import { formatCurrency, roundToCents } from "@shared/number-format";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useThemeColors } from "@/hooks/use-theme";
import type { BillMonthItem } from "@/lib/api/bills";
import { BILL_STATUS_LABELS, BILL_STATUS_PILL, BILL_UNPILLED_STATUSES, type BillStatus } from "@/lib/constants/bills";
import { billStatus, daysUntilDue } from "@/lib/utils/bills";
import { cn } from "@/lib/utils/cn";
import { monthName, shortDate } from "@/lib/utils/month";

const TABULAR = { fontVariant: ["tabular-nums" as const] };

/** "Due Dec 15 • in 3 days", "Due Dec 2 • 5 days late", "Carried to January". */
function timingLabel(item: BillMonthItem, status: BillStatus, today: Date): string {
  if (item.carriedTo) return `Carried to ${monthName(item.carriedTo)}`;
  if (!item.due) return "Not due this month";
  const due = `Due ${shortDate(item.due)}`;
  if (status === "paid" || status === "partial") return due;
  const days = daysUntilDue(item, today) ?? 0;
  if (days === 0) return `${due} • today`;
  const span = `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`;
  return days < 0 ? `${due} • ${span} late` : `${due} • in ${span}`;
}

type RowAction = { label: string; kind: "pay" | "undo" };

function rowAction(status: BillStatus): RowAction | null {
  if (status === "carried") return null;
  if (status === "paid") return { label: "Undo", kind: "undo" };
  if (status === "partial") return { label: "Pay the rest", kind: "pay" };
  return { label: "Mark paid", kind: "pay" };
}

function BillListItem({
  item,
  currency,
  today,
  pending,
  last,
  onOpen,
  onPay,
  onUndo,
}: {
  item: BillMonthItem;
  currency: string;
  today: Date;
  pending: boolean;
  last: boolean;
  onOpen: () => void;
  onPay: () => void;
  onUndo: () => void;
}) {
  const colors = useThemeColors();
  const status = billStatus(item, today);
  const pill = BILL_STATUS_PILL[status];
  const action = rowAction(status);
  const meta = [
    timingLabel(item, status, today),
    BILLING_PERIOD_LABELS[item.bill.billing_period],
    status === "partial" ? `${formatCurrency(item.amountPaid, currency)} paid` : null,
  ]
    .filter(Boolean)
    .join(" • ");
  const amount =
    status === "partial" ? roundToCents(item.amountDue - item.amountPaid) : item.carriedTo ? item.amountPaid : item.amountDue;
  // A month with an actual amount shows it, and the bill's original amount under it in brackets.
  const original = item.actualAmount != null && !item.carriedTo ? formatCurrency(item.bill.amount, currency) : null;

  return (
    <View className={cn("gap-3 px-4 py-3.5", !last && "border-b border-border")}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.bill.name}, ${BILL_STATUS_LABELS[status]}, ${formatCurrency(amount, currency)}${original ? `, originally ${original}` : ""}. ${meta}`}
        accessibilityHint="Opens the bill to edit it"
        onPress={onOpen}
        className="flex-row items-start gap-3 active:opacity-70"
      >
        <View className="flex-1 gap-1">
          <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
            {item.bill.name}
          </Text>
          <Text className="text-xs text-muted-foreground">{meta}</Text>
        </View>
        <View className="items-end gap-1.5">
          <View className="items-end">
            <Text className="text-base font-semibold text-foreground" style={TABULAR}>
              {formatCurrency(amount, currency)}
            </Text>
            {original ? (
              <Text className="text-xs text-muted-foreground" style={TABULAR}>
                {`(${original})`}
              </Text>
            ) : null}
          </View>
          {BILL_UNPILLED_STATUSES.includes(status) ? null : (
            <View className={cn("rounded-full px-2 py-0.5", pill.container)}>
              <Text className={cn("text-[11px] font-semibold", pill.label)}>{BILL_STATUS_LABELS[status]}</Text>
            </View>
          )}
        </View>
      </Pressable>

      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${action.label}: ${item.bill.name}`}
          accessibilityState={{ busy: pending, disabled: pending }}
          disabled={pending}
          onPress={action.kind === "pay" ? onPay : onUndo}
          className={cn(
            "min-h-10 flex-row items-center justify-center self-end rounded-lg px-4 active:opacity-80",
            action.kind === "pay" ? "bg-primary" : "border border-hairline-strong bg-card",
            pending && "opacity-60",
          )}
        >
          {pending ? (
            <ActivityIndicator color={action.kind === "pay" ? colors["primary-foreground"] : colors.primary} />
          ) : (
            <Text
              className={cn(
                "text-sm font-semibold",
                action.kind === "pay" ? "text-primary-foreground" : "text-foreground",
              )}
            >
              {action.label}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

export function BillList({
  items,
  currency,
  today,
  pendingId,
  onOpen,
  onPay,
  onUndo,
}: {
  items: BillMonthItem[];
  currency: string;
  today: Date;
  /** The bill whose payment is being saved. */
  pendingId: string | null;
  onOpen: (item: BillMonthItem) => void;
  onPay: (item: BillMonthItem) => void;
  onUndo: (item: BillMonthItem) => void;
}) {
  return (
    <Card>
      {items.map((item, i) => (
        <BillListItem
          key={item.bill.id}
          item={item}
          currency={currency}
          today={today}
          pending={pendingId === item.bill.id}
          last={i === items.length - 1}
          onOpen={() => onOpen(item)}
          onPay={() => onPay(item)}
          onUndo={() => onUndo(item)}
        />
      ))}
    </Card>
  );
}

export function BillListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Card>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className={cn("gap-3 px-4 py-4", i < rows - 1 && "border-b border-border")}>
          <View className="flex-row items-start gap-3">
            <View className="flex-1 gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </View>
            <View className="items-end gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-14 rounded-full" />
            </View>
          </View>
          <Skeleton className="h-10 w-24 self-end rounded-lg" />
        </View>
      ))}
    </Card>
  );
}
