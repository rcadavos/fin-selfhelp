import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import {
  BILL_MONTH_NAMES,
  BILLING_PERIODS,
  BILLING_PERIOD_LABELS,
  SEMIANNUAL_INTERVAL_MONTHS,
  billingPeriodUsesDueMonth,
  semiannualDueMonths0,
  type BillingPeriod,
} from "@shared/billing-period";
import { ordinal, roundToCents } from "@shared/number-format";

import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useSnackbar } from "@/components/app/snackbar-provider";
import { Button } from "@/components/ui/button";
import { ChoiceChipGrid } from "@/components/ui/choice-chip";
import { Input } from "@/components/ui/input";
import { deleteBill, saveBill, type Bill } from "@/lib/api/bills";
import { WEB_ROUTES } from "@/lib/constants/app";
import { BILL_DUE_DAYS } from "@/lib/constants/bills";
import { invalidateAfterBillChange } from "@/lib/query/bills";
import { monthTitle } from "@/lib/utils/month";
import { openWebPath } from "@/lib/utils/open-web";

type BillFormState = {
  name: string;
  amount: string;
  billingPeriod: BillingPeriod;
  /** Yearly: the month (1–12). Semi-annual: the first of its two months (1–6). */
  dueMonth: number;
  dueDay: number | null;
  /** What the bill actually came to in the month the form was opened for. Empty keeps the original amount. */
  actualAmount: string;
};

function formFromBill(bill: Bill | undefined, actualAmount: number | null): BillFormState {
  if (!bill) {
    return {
      name: "",
      amount: "",
      billingPeriod: "monthly",
      dueMonth: new Date().getMonth() + 1,
      dueDay: null,
      actualAmount: "",
    };
  }
  const day = Number(/^\d{4}-\d{2}-(\d{2})/.exec(bill.due_date)?.[1]);
  return {
    name: bill.name,
    amount: String(bill.amount),
    billingPeriod: bill.billing_period,
    dueMonth:
      bill.billing_period === "semiannual"
        ? semiannualDueMonths0(bill.due_month)[0] + 1
        : (bill.due_month ?? 1),
    dueDay: Number.isInteger(day) && day >= 1 && day <= 31 ? day : null,
    actualAmount: actualAmount != null ? String(actualAmount) : "",
  };
}

/** A typed amount as a number, ignoring thousands separators. */
function parseAmount(text: string): number {
  return Number(text.replace(/,/g, "").trim());
}

const PERIOD_OPTIONS = BILLING_PERIODS.map((value) => ({ value, label: BILLING_PERIOD_LABELS[value] }));

const MONTH_OPTIONS = BILL_MONTH_NAMES.map((label, i) => ({ value: i + 1, label }));

const SEMIANNUAL_OPTIONS = BILL_MONTH_NAMES.slice(0, SEMIANNUAL_INTERVAL_MONTHS).map((label, i) => ({
  value: i + 1,
  label: `${label} and ${BILL_MONTH_NAMES[i + SEMIANNUAL_INTERVAL_MONTHS]}`,
}));

const DAY_OPTIONS = BILL_DUE_DAYS.map((day) => ({ value: day, label: String(day), accessibilityLabel: ordinal(day) }));

function FieldError({ message }: { message: string | null }) {
  return message ? <Text className="text-sm text-destructive">{message}</Text> : null;
}

function FieldLabel({ children, hint }: { children: string; hint?: string }) {
  return (
    <View className="gap-0.5">
      <Text className="text-sm font-medium text-foreground">{children}</Text>
      {hint ? <Text className="text-xs text-muted-foreground">{hint}</Text> : null}
    </View>
  );
}

/**
 * Add a bill, or edit one: its name, amount, how often it repeats and when it is due,
 * plus what it actually came to in `month` (the month the Bills list was showing).
 * Reminders, the linked account and auto-debit are set on the web, and saving here
 * leaves them as they are.
 */
export function BillForm({
  bill,
  month,
  actualAmount = null,
}: {
  bill?: Bill;
  /** `YYYY-MM`: the month the actual amount belongs to. */
  month: string;
  /** The bill's actual amount in `month`, or null when it has none. */
  actualAmount?: number | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showSuccess } = useSnackbar();
  const [form, setForm] = useState<BillFormState>(() => formFromBill(bill, actualAmount));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = parseAmount(form.amount);
  const actual = form.actualAmount.trim() ? parseAmount(form.actualAmount) : null;
  const monthLabel = monthTitle(month);
  const problems = {
    name: form.name.trim() ? null : "Give the bill a name.",
    amount: Number.isFinite(amount) && amount > 0 ? null : "Enter an amount above zero.",
    actualAmount:
      actual === null || (Number.isFinite(actual) && actual > 0) ? null : "Enter an amount above zero, or leave it empty.",
    dueDay: form.dueDay ? null : "Pick the day it is due.",
  };
  const shown = (message: string | null) => (submitted ? message : null);

  function set<K extends keyof BillFormState>(key: K, value: BillFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setPeriod(billingPeriod: BillingPeriod) {
    setForm((prev) => ({
      ...prev,
      billingPeriod,
      // Semi-annual picks the first of its two months, so a later one folds back (Sep → Mar).
      dueMonth: billingPeriod === "semiannual" ? semiannualDueMonths0(prev.dueMonth)[0] + 1 : prev.dueMonth,
    }));
  }

  function done() {
    if (router.canGoBack()) router.back();
    else router.replace("/bills");
  }

  async function handleSave() {
    setSubmitted(true);
    if (problems.name || problems.amount || problems.actualAmount || !form.dueDay) return;
    // Only a changed actual amount is sent, so an ordinary edit never touches the month's payment.
    const actualChanged =
      actual === null ? actualAmount !== null : actualAmount === null || roundToCents(actual) !== roundToCents(actualAmount);
    setSaving(true);
    setError(null);
    try {
      await saveBill(
        {
          name: form.name,
          amount,
          dueDay: form.dueDay,
          billingPeriod: form.billingPeriod,
          dueMonth: form.dueMonth,
        },
        bill?.id,
        actualChanged ? { month, amount: actual } : undefined,
      );
      await invalidateAfterBillChange(queryClient);
      done();
      // The form closes, so this is the only sign the save went through.
      const name = form.name.trim();
      showSuccess(bill ? `Your changes to ${name} are saved.` : `${name} is added to your bills.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The bill could not be saved. Please try again.");
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!bill) return;
    setDeleting(true);
    try {
      await deleteBill(bill.id);
      setConfirmingDelete(false);
      await invalidateAfterBillChange(queryClient);
      done();
      showSuccess(`${bill.name} is deleted.`);
    } catch (e) {
      setConfirmingDelete(false);
      setError(e instanceof Error ? e.message : "The bill could not be deleted. Please try again.");
      setDeleting(false);
    }
  }

  return (
    <View className="gap-6">
      <View className="gap-1.5">
        <Input
          label="Name"
          placeholder="e.g. Internet, Car insurance"
          value={form.name}
          onChangeText={(v) => set("name", v)}
          autoCapitalize="sentences"
          returnKeyType="next"
        />
        <FieldError message={shown(problems.name)} />
      </View>

      <View className="gap-1.5">
        <Input
          label="Original amount"
          placeholder="0.00"
          value={form.amount}
          onChangeText={(v) => set("amount", v)}
          keyboardType="decimal-pad"
          inputMode="decimal"
        />
        <FieldError message={shown(problems.amount)} />
      </View>

      <View className="gap-1.5">
        <Input
          label={`Adjusted/Actual amount paid for ${monthLabel} (optional)`}
          placeholder="Same as original"
          value={form.actualAmount}
          onChangeText={(v) => set("actualAmount", v)}
          keyboardType="decimal-pad"
          inputMode="decimal"
        />
        <Text className="text-xs text-muted-foreground">
          {`Only for ${monthLabel}: your totals and Mark paid use it instead of the original amount that month. Other months keep the original.`}
        </Text>
        <FieldError message={shown(problems.actualAmount)} />
      </View>

      <View className="gap-2">
        <FieldLabel>Repeats</FieldLabel>
        <ChoiceChipGrid
          accessibilityLabel="Repeats"
          options={PERIOD_OPTIONS}
          value={form.billingPeriod}
          onChange={setPeriod}
          columns={2}
        />
      </View>

      {form.billingPeriod === "quarterly" ? (
        <Text className="-mt-3 text-xs text-muted-foreground">Due in January, April, July and October.</Text>
      ) : null}

      {billingPeriodUsesDueMonth(form.billingPeriod) ? (
        <View className="gap-2">
          {form.billingPeriod === "semiannual" ? (
            <>
              <FieldLabel hint="It is due in both months, every year.">Due months</FieldLabel>
              <ChoiceChipGrid
                accessibilityLabel="Due months"
                options={SEMIANNUAL_OPTIONS}
                value={form.dueMonth}
                onChange={(v) => set("dueMonth", v)}
                columns={2}
              />
            </>
          ) : (
            <>
              <FieldLabel>Due month</FieldLabel>
              <ChoiceChipGrid
                accessibilityLabel="Due month"
                options={MONTH_OPTIONS}
                value={form.dueMonth}
                onChange={(v) => set("dueMonth", v)}
                columns={4}
              />
            </>
          )}
        </View>
      ) : null}

      <View className="gap-2">
        <FieldLabel hint="In a shorter month it falls on the last day.">Due day</FieldLabel>
        <ChoiceChipGrid
          accessibilityLabel="Due day"
          options={DAY_OPTIONS}
          value={form.dueDay}
          onChange={(v) => set("dueDay", v)}
          columns={7}
        />
        <FieldError message={shown(problems.dueDay)} />
      </View>

      <View className="gap-3">
        {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
        <Button label={bill ? "Save changes" : "Add bill"} loading={saving} onPress={handleSave} />
        {bill ? (
          <Button label="Delete bill" variant="ghost" onPress={() => setConfirmingDelete(true)} disabled={saving} />
        ) : null}
      </View>

      {bill ? (
        <View className="gap-3 rounded-lg border border-border bg-card p-4">
          <Text className="text-sm text-muted-foreground">
            Reminders, auto-debit, the linked account and part payments are set on the web.
          </Text>
          <Button
            label="Open this bill on the web"
            variant="outline"
            onPress={() => openWebPath(`${WEB_ROUTES.bills}/${bill.id}`)}
          />
        </View>
      ) : null}

      <ConfirmDialog
        open={confirmingDelete}
        title={`Delete ${bill?.name ?? "this bill"}?`}
        description="Its payments go with it, and any money they took from an account goes back."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />
    </View>
  );
}

export function BillFormSkeleton() {
  return (
    <View className="gap-6">
      {[0, 1, 2, 3].map((i) => (
        <View key={i} className="gap-2">
          <View className="h-4 w-24 rounded-md bg-muted" />
          <View className="h-12 w-full rounded-lg bg-muted" />
        </View>
      ))}
    </View>
  );
}
