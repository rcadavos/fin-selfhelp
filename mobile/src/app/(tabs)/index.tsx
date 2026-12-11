import { useQueryClient, useSuspenseQueries, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useRouter } from "expo-router";
import { Suspense } from "react";
import { Text } from "react-native";

import { computeNetBalance, sortAccountsCashFirst } from "@shared/accounts";
import { summariseMonthSpending } from "@shared/month-spending";

import { AccountList, AccountListSkeleton } from "@/components/accounts/account-list";
import { EmptyAccounts } from "@/components/accounts/empty-accounts";
import { NetBalanceCard, NetBalanceCardSkeleton } from "@/components/accounts/net-balance-card";
import { Screen, ScreenSection } from "@/components/app/screen";
import { BillList, BillListSkeleton } from "@/components/bills/bill-list";
import { BillsSummaryCard, BillsSummaryCardSkeleton } from "@/components/bills/bills-summary-card";
import { EmptyBills } from "@/components/bills/empty-bills";
import { MonthSpendingCard, MonthSpendingCardSkeleton } from "@/components/spending/month-spending-card";
import { Card } from "@/components/ui/card";
import { useUser } from "@/contexts/user-context";
import { useAppMode } from "@/hooks/use-app-mode";
import { useBillPayment } from "@/hooks/use-bill-payment";
import { accountBalancesQueryOptions, accountsQueryOptions, refetchAccountQueries } from "@/lib/query/accounts";
import { billsMonthQueryOptions, refetchBillQueries } from "@/lib/query/bills";
import { monthSpendingQueryOptions, refetchSpendingQueries } from "@/lib/query/spending";
import { billStatus, isClosedStatus, sortBillItems, summariseBills } from "@/lib/utils/bills";
import { monthKey, monthName, startOfToday } from "@/lib/utils/month";
import { getFirstName, getGreeting } from "@/lib/utils/user";

export { RouteErrorBoundary as ErrorBoundary } from "@/components/app/route-error-boundary";

const DASHBOARD_ACCOUNT_LIMIT = 5;

const DASHBOARD_BILL_LIMIT = 5;

export default function DashboardScreen() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const { isFeatureEnabled } = useAppMode();
  const firstName = getFirstName(user);
  // Bills mode switches accounts off, so the dashboard leads with this month's bills instead.
  const showAccounts = isFeatureEnabled("accounts");

  return (
    <Screen
      title={firstName ? `${getGreeting()}, ${firstName}` : getGreeting()}
      subtitle={showAccounts ? "Here's where your money stands." : "Here's what is still to pay this month."}
      onRefresh={() =>
        showAccounts
          ? Promise.all([
              refetchAccountQueries(queryClient),
              refetchBillQueries(queryClient),
              refetchSpendingQueries(queryClient),
            ])
          : refetchBillQueries(queryClient)
      }
    >
      {showAccounts ? (
        <Suspense
          fallback={
            <>
              <NetBalanceCardSkeleton />
              <BillsSummaryCardSkeleton />
              <MonthSpendingCardSkeleton />
              <AccountListSkeleton />
            </>
          }
        >
          <DashboardContent />
        </Suspense>
      ) : (
        <Suspense
          fallback={
            <>
              <BillsSummaryCardSkeleton />
              <BillListSkeleton rows={3} />
            </>
          }
        >
          <BillsDashboardContent />
        </Suspense>
      )}
    </Screen>
  );
}

/** Bills mode: the month's Left to pay figure and the next bills still open, soonest first. */
function BillsDashboardContent() {
  const router = useRouter();
  const month = monthKey();
  const { data } = useSuspenseQuery(billsMonthQueryOptions(month));
  const { pendingId, pay, undo } = useBillPayment(month);

  const today = startOfToday();
  const items = sortBillItems(data.items, today);
  const open = items.filter((item) => !isClosedStatus(billStatus(item, today)));

  return (
    <>
      {items.length > 0 ? (
        <BillsSummaryCard summary={summariseBills(data.items, today)} currency={data.currency} />
      ) : null}

      <ScreenSection
        title={`Still to pay in ${monthName(month)}`}
        action={
          items.length > 0 ? (
            <Link href="/bills">
              <Text className="text-sm font-medium text-primary">See all</Text>
            </Link>
          ) : null
        }
      >
        {items.length === 0 ? (
          <EmptyBills month={month} onAdd={() => router.push("/bills/new")} />
        ) : open.length === 0 ? (
          <Card className="items-center p-6">
            <Text className="text-base font-semibold text-foreground">{`Every bill in ${monthName(month)} is paid`}</Text>
          </Card>
        ) : (
          <BillList
            items={open.slice(0, DASHBOARD_BILL_LIMIT)}
            currency={data.currency}
            today={today}
            pendingId={pendingId}
            onOpen={(item) => router.push({ pathname: "/bills/[id]", params: { id: item.bill.id } })}
            onPay={pay}
            onUndo={undo}
          />
        )}
      </ScreenSection>
    </>
  );
}

/**
 * This month as on the web dashboard: bills left to pay with the amount paid so far,
 * then spent this month (bills paid + expenses) and the month's total (all its bills +
 * expenses). The total is what is spent plus what is left to pay.
 */
function MonthBillsAndSpending() {
  const month = monthKey();
  const [{ data: bills }, { data: spending }] = useSuspenseQueries({
    queries: [billsMonthQueryOptions(month), monthSpendingQueryOptions(month)],
  });
  const summary = summariseBills(bills.items, startOfToday());

  return (
    <>
      {bills.items.length > 0 ? <BillsSummaryCard summary={summary} currency={bills.currency} /> : null}
      <MonthSpendingCard summary={summariseMonthSpending(spending, summary.left)} currency={bills.currency} />
    </>
  );
}

function DashboardContent() {
  // One call so both requests start together instead of the second waiting on the first.
  const [{ data: accounts }, { data: balances }] = useSuspenseQueries({
    queries: [accountsQueryOptions(), accountBalancesQueryOptions()],
  });

  const includedCount = accounts.filter((a) => a.include_in_net_balance).length;
  const shown = sortAccountsCashFirst(accounts).slice(0, DASHBOARD_ACCOUNT_LIMIT);

  return (
    <>
      <NetBalanceCard amount={computeNetBalance(accounts, balances)} includedCount={includedCount} />
      <Suspense
        fallback={
          <>
            <BillsSummaryCardSkeleton />
            <MonthSpendingCardSkeleton />
          </>
        }
      >
        <MonthBillsAndSpending />
      </Suspense>
      <ScreenSection
        title="Accounts"
        action={
          accounts.length > DASHBOARD_ACCOUNT_LIMIT ? (
            <Link href="/accounts">
              <Text className="text-sm font-medium text-primary">See all</Text>
            </Link>
          ) : null
        }
      >
        {accounts.length === 0 ? <EmptyAccounts /> : <AccountList accounts={shown} balances={balances} />}
      </ScreenSection>
    </>
  );
}
