// No user id in the keys: `UserProvider` clears the whole cache when the user changes.
export const queryKeys = {
  all: ["omni-trak"] as const,
  accounts: () => [...queryKeys.all, "accounts"] as const,
  accountBalances: () => [...queryKeys.accounts(), "balances"] as const,
  bills: () => [...queryKeys.all, "bills"] as const,
  billsMonth: (month: string) => [...queryKeys.bills(), "month", month] as const,
  bill: (id: string) => [...queryKeys.bills(), "bill", id] as const,
  billActualAmount: (id: string, month: string) => [...queryKeys.bill(id), "actual", month] as const,
  spending: () => [...queryKeys.all, "spending"] as const,
  spendingMonth: (month: string) => [...queryKeys.spending(), "month", month] as const,
  twoFactorStatus: () => [...queryKeys.all, "two-factor-status"] as const,
  appMode: () => [...queryKeys.all, "app-mode"] as const,
  setupSettings: () => [...queryKeys.all, "setup-settings"] as const,
};
