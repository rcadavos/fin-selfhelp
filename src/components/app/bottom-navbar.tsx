"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  Receipt,
  Plus,
  Wallet,
  Bell,
  LayoutDashboard,
  MoreHorizontal,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddEntryPanel } from "@/components/dashboard/add-entry-panel";
import { isSidebarNavActive, navItems } from "@/components/app/app-sidebar";
import { MoreMenuSheet } from "@/components/app/more-menu-sheet";
import { useAppMode } from "@/hooks/use-app-mode";
import { ADD_PLANNED_EXPENSE_ROUTE, type AppModeId } from "@/lib/constants/app-mode";
import { APP_BOTTOM_NAVBAR_ID } from "@/lib/constants/floating-buttons";

type BottomNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact: boolean;
  excludes?: string[];
};

/** Five slots only (see CLAUDE.md): two items, the FAB, one item, then More. */
const MODE_ITEMS: Record<AppModeId, { left: BottomNavItem[]; right: BottomNavItem[] }> = {
  full: {
    left: [
      { href: "/dashboard/expenses", label: "Expenses", icon: Banknote, exact: false, excludes: ["/dashboard/expenses/categories"] },
      { href: "/dashboard/bills", label: "Bills", icon: Receipt, exact: false },
    ],
    right: [
      { href: "/dashboard/accounts", label: "Accounts", icon: Wallet, exact: false },
    ],
  },
  bills: {
    left: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/dashboard/bills", label: "Bills", icon: Receipt, exact: false },
    ],
    right: [
      { href: "/dashboard/to-do", label: "Reminders", icon: Bell, exact: false },
    ],
  },
};

const fabClassName =
  "relative -top-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg active:scale-95 transition-transform";

export function BottomNavbar() {
  const pathname = usePathname();
  const [addOpen, setAddOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const { mode, isFeatureEnabled } = useAppMode();

  const { left: leftItems, right: rightItems } = MODE_ITEMS[mode];
  const canQuickAdd = isFeatureEnabled("quickAddEntry");
  // The More sheet lists the sidebar's pages for this mode, minus the ones already on the bar.
  const moreItems = useMemo(() => {
    const barHrefs = new Set([...MODE_ITEMS[mode].left, ...MODE_ITEMS[mode].right].map((item) => item.href));
    return navItems.filter(
      (item) => (!item.feature || isFeatureEnabled(item.feature)) && !barHrefs.has(item.href)
    );
  }, [mode, isFeatureEnabled]);
  // On a page from the sheet no bar item lights up, so More does.
  const moreItemActive = moreItems.some((item) => isSidebarNavActive(pathname, item.href));

  function NavItem({ href, label, icon: Icon, exact, excludes }: BottomNavItem) {
    const isActive =
      (exact ? pathname === href : pathname === href || pathname?.startsWith(`${href}/`)) &&
      !excludes?.some((e) => pathname?.startsWith(e));
    return (
      <Link
        href={href}
        className={cn(
          "flex flex-1 flex-col items-center justify-center gap-1 py-3 transition-colors",
          isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Icon className={cn("h-6 w-6", isActive && "fill-primary/10")} />
        <span className="text-[10px] font-medium">{label}</span>
      </Link>
    );
  }

  return (
    <>
      <nav
        // The id is what the scroll-to-top button's `:has()` classes look for.
        id={APP_BOTTOM_NAVBAR_ID}
        className="fixed bottom-0 left-0 right-0 z-50 flex min-h-16 items-stretch border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {leftItems.map((item) => <NavItem key={item.href} {...item} />)}

        {/* FAB — without the Add Entry panel it falls back to adding a bill */}
        <div className="flex flex-1 items-center justify-center">
          {canQuickAdd ? (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className={fabClassName}
              aria-label="Add entry"
            >
              <Plus className="h-7 w-7" strokeWidth={2.5} />
            </button>
          ) : (
            <Link
              href={ADD_PLANNED_EXPENSE_ROUTE}
              className={fabClassName}
              aria-label="Add bill"
            >
              <Plus className="h-7 w-7" strokeWidth={2.5} />
            </Link>
          )}
        </div>

        {rightItems.map((item) => <NavItem key={item.href} {...item} />)}

        {/* More — the Bills mode switch and every page the bar leaves out */}
        <MoreMenuSheet
          open={moreOpen}
          onOpenChange={setMoreOpen}
          items={moreItems}
          trigger={
            <button
              type="button"
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 py-3 transition-colors",
                moreOpen || moreItemActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
              aria-label="More"
            >
              <MoreHorizontal className="h-6 w-6" />
              <span className="text-[10px] font-medium">More</span>
            </button>
          }
        />
      </nav>

      {canQuickAdd && <AddEntryPanel open={addOpen} onClose={() => setAddOpen(false)} />}
    </>
  );
}
