"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AmountInput } from "@/components/ui/amount-input";
import { Label } from "@/components/ui/label";
import { parseActualAmount } from "@/lib/shared/bill-amount";
import { roundMoney } from "@/lib/planned-expenses/carry-over";
import { formatCurrency } from "@/lib/utils";

export type ActualAmountPaymentDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Display name of the bill (note or category label). */
  billLabel: string;
  /** The month being paid, e.g. "December 2026". */
  monthLabel: string;
  /** The bill's original amount. */
  originalAmount: number;
  /** The month's actual amount so far, or null when it has none. Pre-fills the input. */
  actualAmount: number | null;
  /** A balance carried into the month, paid on top of the actual amount. 0 when none. */
  carriedIn: number;
  /** Called with the month's actual amount, without anything carried in. */
  onSubmit: (actualAmount: number) => Promise<void> | void;
  isPending: boolean;
  /** ISO 4217 code from the user's preferences; pesos when omitted. */
  currency?: string;
};

/**
 * Mark a bill paid at what it actually came to this month. The amount entered is
 * saved as the month's actual amount, so the dashboards count it for that month
 * only, and the month is paid in full at it.
 */
export function ActualAmountPaymentDialog({
  open,
  onClose,
  billLabel,
  monthLabel,
  originalAmount,
  actualAmount,
  carriedIn,
  onSubmit,
  isPending,
  currency,
}: ActualAmountPaymentDialogProps) {
  const initial = String(actualAmount ?? originalAmount);
  const [value, setValue] = useState(initial);

  useEffect(() => {
    if (open) setValue(initial);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const actualNum = parseActualAmount(value.trim());
  const paysNow = actualNum != null ? roundMoney(actualNum + carriedIn) : null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (actualNum == null || isPending) return;
    void onSubmit(actualNum);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark paid with actual amount</DialogTitle>
          <p className="text-xs text-muted-foreground">
            {billLabel} • {monthLabel}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="surface border bg-muted/30 px-3 py-2.5 text-xs">
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">Original amount</span>
              <span className="font-semibold tabular-nums">{formatCurrency(originalAmount, currency)}</span>
            </div>
            {carriedIn > 0 && (
              <div className="flex justify-between py-0.5">
                <span className="text-muted-foreground">Carried in from last month</span>
                <span className="font-semibold tabular-nums">{formatCurrency(carriedIn, currency)}</span>
              </div>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="actual-amount">Actual amount paid for {monthLabel}</Label>
            <AmountInput
              id="actual-amount"
              placeholder="0.00"
              value={value}
              onChange={setValue}
              autoFocus
            />
            <p className="text-[11px] text-muted-foreground">
              {actualNum != null
                ? `Saved as ${monthLabel}'s actual amount. Other months keep the original amount.`
                : "Enter an amount above zero."}
            </p>
            {paysNow != null && carriedIn > 0 && (
              <p className="text-[11px] text-muted-foreground">
                Paid with the carried balance:{" "}
                <span className="font-semibold tabular-nums text-foreground">
                  {formatCurrency(paysNow, currency)}
                </span>
              </p>
            )}
          </div>

          <DialogFooter>
            <div className="flex w-full gap-2">
              <Button type="button" variant="outline" className="w-1/2" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" className="w-1/2" disabled={actualNum == null || isPending}>
                {isPending ? "Saving…" : "Mark paid"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
