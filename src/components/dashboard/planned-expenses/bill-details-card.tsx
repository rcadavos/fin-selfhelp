import Link from "next/link";
import {
  Bell,
  CalendarClock,
  CalendarPlus,
  CalendarX2,
  Car,
  Pencil,
  Receipt,
  Repeat,
  Tag,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Amount } from "@/components/passbook/amount";
import { reminderLabelFor } from "@/components/dashboard/planned-expenses/expense-row";
import { billDueLabel } from "@/lib/planned-expenses/bill-history";
import { BILLING_PERIOD_LABELS } from "@/lib/constants/bills";
import { labelForVehicleExpenseCategory } from "@/lib/constants/vehicle-categories";
import { cn, formatCurrency } from "@/lib/utils";
import type { AccountRow } from "@/actions/accounts";
import type { BillRow } from "@/actions/bills";
import type { VehicleRow } from "@/actions/vehicles";

function longDate(ymd: string): string {
  const d = new Date(ymd);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

/** The bill's own settings as a list, each with its icon, and its notes underneath. */
export function BillDetailsCard({
  bill,
  categoryLabel,
  account,
  showAccount,
  vehicle,
  vehicleColor,
  autoDebitRuns,
  actualAmount,
  monthLabel,
  currency,
  onEdit,
  className,
}: {
  bill: BillRow;
  categoryLabel: string;
  account: AccountRow | null;
  /** Accounts are off in bills mode: the link would lead to a page that mode blocks. */
  showAccount: boolean;
  vehicle: VehicleRow | null;
  vehicleColor: string | null;
  /** Auto-debit is on for the bill and the app mode lets it run. */
  autoDebitRuns: boolean;
  /** This month's actual amount, or null when the month uses the bill's amount. */
  actualAmount: number | null;
  /** The month `actualAmount` is for, e.g. "December 2026". */
  monthLabel: string;
  currency: string;
  onEdit: () => void;
  className?: string;
}) {
  const rows: { label: string; icon: LucideIcon; value: React.ReactNode }[] = [
    {
      label: "Amount",
      icon: Receipt,
      value:
        actualAmount != null ? (
          // This month's actual amount, with the bill's original amount under it.
          <span className="flex flex-col items-end" title={`Actual amount for ${monthLabel}`}>
            <Amount value={actualAmount} currency={currency} />
            <span className="font-mono text-[11px] font-normal text-muted-foreground">
              ({formatCurrency(bill.amount, currency)})
            </span>
          </span>
        ) : (
          <Amount value={bill.amount} currency={currency} />
        ),
    },
    { label: "Category", icon: Tag, value: categoryLabel },
    { label: "Repeats", icon: Repeat, value: BILLING_PERIOD_LABELS[bill.billing_period] },
    { label: "Due", icon: CalendarClock, value: billDueLabel(bill) },
    { label: "Ends", icon: CalendarX2, value: bill.end_date ? longDate(bill.end_date) : null },
    ...(showAccount
      ? [
          {
            label: "Paid from",
            icon: Wallet,
            value: account ? (
              <Link
                href={`/dashboard/accounts/${account.id}`}
                className="inline-flex max-w-full items-center gap-1.5 hover:underline"
              >
                <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: account.color }} />
                <span className="truncate">{account.account_alias}</span>
              </Link>
            ) : (
              <span className="font-normal text-muted-foreground">Not linked</span>
            ),
          },
        ]
      : []),
    {
      label: "Vehicle",
      icon: Car,
      value: vehicle ? (
        <span className="inline-flex max-w-full items-center gap-1.5">
          <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: vehicleColor ?? undefined }} />
          <span className="truncate">
            {vehicle.name}
            {bill.vehicle_category && (
              <span className="font-normal text-muted-foreground">
                {" "}
                • {labelForVehicleExpenseCategory(bill.vehicle_category)}
              </span>
            )}
          </span>
        </span>
      ) : null,
    },
    {
      label: "Reminders",
      icon: Bell,
      value: reminderLabelFor(bill.reminder_days_before) ?? (
        <span className="font-normal text-muted-foreground">Off</span>
      ),
    },
    { label: "Auto-debit", icon: Zap, value: bill.is_auto_debit ? (autoDebitRuns ? "On" : "Paused") : null },
    {
      label: "Added",
      icon: CalendarPlus,
      value: new Date(bill.created_at).toLocaleDateString("en-PH", { year: "numeric", month: "long" }),
    },
  ].filter((row) => row.value != null && row.value !== "");

  const notes = bill.notes?.trim();

  return (
    <section
      aria-labelledby="bill-details-heading"
      className={cn("surface border border-border bg-card p-4 shadow-[var(--shadow)] sm:p-5", className)}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <h2 id="bill-details-heading" className="text-[13.5px] font-semibold">
          Details
        </h2>
        <Button variant="ghost" size="sm" onClick={onEdit} className="-my-1 -mr-2 gap-1.5 text-primary hover:text-primary">
          <Pencil className="size-3.5" aria-hidden />
          Edit
        </Button>
      </div>

      <ul className="divide-y divide-border/60">
        {rows.map(({ label, icon: Icon, value }) => (
          <li key={label} className="flex items-center gap-3 py-3 last:pb-0">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
            >
              <Icon className="size-4" />
            </span>
            <span className="shrink-0 text-[13px] text-muted-foreground">{label}</span>
            <span className="ml-auto min-w-0 truncate pl-2 text-right text-[13.5px] font-medium">{value}</span>
          </li>
        ))}
      </ul>

      {bill.is_auto_debit && (
        <p className="mt-4 border-t border-border pt-4 text-[12px] leading-relaxed text-muted-foreground">
          {autoDebitRuns
            ? "Paid automatically from its account on each due date."
            : "Auto-debit is still on for this bill, but it is paused in Bills & reminders mode, so mark it paid yourself. Turn Full cashflow back on in Settings to resume it."}
        </p>
      )}

      {notes && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-[11.5px] font-medium text-muted-foreground">Notes</p>
          <p className="mt-1.5 whitespace-pre-line break-words text-[13px] leading-relaxed">{notes}</p>
        </div>
      )}
    </section>
  );
}
