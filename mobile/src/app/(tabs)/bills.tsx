import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ChevronRight, ExternalLink } from "lucide-react-native";
import { Suspense, useState, useTransition } from "react";
import { Pressable, Text, View } from "react-native";

import { BillList, BillListSkeleton } from "@/components/bills/bill-list";
import { BillsSummaryCard, BillsSummaryCardSkeleton } from "@/components/bills/bills-summary-card";
import { EmptyBills } from "@/components/bills/empty-bills";
import { MonthSwitcher } from "@/components/bills/month-switcher";
import { Screen, ScreenSection } from "@/components/app/screen";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useThemeColors } from "@/hooks/use-theme";
import { markBillPaid, markBillUnpaid, type BillMonthItem } from "@/lib/api/bills";
import { WEB_ROUTES } from "@/lib/constants/app";
import { billsMonthQueryOptions, invalidateAfterBillChange, refetchBillQueries } from "@/lib/query/bills";
import { sortBillItems, summariseBills } from "@/lib/utils/bills";
import { monthKey, monthName, startOfToday } from "@/lib/utils/month";
import { openWebPath } from "@/lib/utils/open-web";

export { RouteErrorBoundary as ErrorBoundary } from "@/components/app/route-error-boundary";

export default function BillsScreen() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(() => monthKey());
  // A transition keeps the current month on screen while the next one loads.
  const [, startTransition] = useTransition();

  return (
    <Screen
      title="Bills"
      subtitle="What is due this month, and what is paid."
      onRefresh={() => refetchBillQueries(queryClient)}
    >
      <MonthSwitcher month={month} onChange={(next) => startTransition(() => setMonth(next))} />
      <Suspense
        fallback={
          <>
            <BillsSummaryCardSkeleton />
            <BillListSkeleton />
          </>
        }
      >
        <BillsContent month={month} />
      </Suspense>
    </Screen>
  );
}

function BillsContent({ month }: { month: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const colors = useThemeColors();
  const { data } = useSuspenseQuery(billsMonthQueryOptions(month));
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const today = startOfToday();
  const items = sortBillItems(data.items, today);
  const summary = summariseBills(data.items, today);

  const addBill = () => router.push("/bills/new");
  const openBill = (item: BillMonthItem) => router.push({ pathname: "/bills/[id]", params: { id: item.bill.id } });

  async function runPayment(item: BillMonthItem, action: "pay" | "undo") {
    setError(null);
    setPendingId(item.bill.id);
    const res =
      action === "pay" ? await markBillPaid(item.bill.id, month) : await markBillUnpaid(item.bill.id, month);
    if (res.ok) await invalidateAfterBillChange(queryClient);
    else setError(res.error);
    setPendingId(null);
  }

  return (
    <>
      {items.length > 0 ? <BillsSummaryCard summary={summary} currency={data.currency} /> : null}

      {error ? (
        <Card className="gap-3 border-destructive/40 p-4">
          <Text accessibilityRole="alert" className="text-sm text-destructive">
            {error}
          </Text>
          <Button label="OK" variant="outline" onPress={() => setError(null)} />
        </Card>
      ) : null}

      <ScreenSection
        title={`Bills in ${monthName(month)}`}
        action={
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={addBill}
            className="min-h-11 justify-center active:opacity-70"
          >
            <Text className="text-sm font-semibold text-primary">Add a bill</Text>
          </Pressable>
        }
      >
        {items.length === 0 ? (
          <EmptyBills month={month} onAdd={addBill} />
        ) : (
          <BillList
            items={items}
            currency={data.currency}
            today={today}
            pendingId={pendingId}
            onOpen={openBill}
            onPay={(item) => runPayment(item, "pay")}
            onUndo={(item) => runPayment(item, "undo")}
          />
        )}
      </ScreenSection>

      <Card>
        <Pressable
          accessibilityRole="link"
          onPress={() => openWebPath(WEB_ROUTES.bills)}
          className="flex-row items-center gap-3 p-4 active:opacity-70"
        >
          <ExternalLink color={colors.primary} size={20} />
          <View className="flex-1 gap-0.5">
            <Text className="text-base font-medium text-foreground">More on the web</Text>
            <Text className="text-xs text-muted-foreground">
              Part payments, carry-overs, reminders and auto-debit.
            </Text>
          </View>
          <ChevronRight color={colors["muted-foreground"]} size={18} />
        </Pressable>
      </Card>
    </>
  );
}
