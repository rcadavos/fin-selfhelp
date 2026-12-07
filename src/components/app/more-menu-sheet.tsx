"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Gem } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUser } from "@/hooks/use-user";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AccountAvatar } from "@/components/app/account-avatar";
import { getAccountDisplayName } from "@/components/app/account-dropdown-menu";
import { BillsModeToggle } from "@/components/app/bills-mode-toggle";
import { CurrentPlanBadge } from "@/components/app/plan-badge";
import { TextSizeControl } from "@/components/text-size-menu";
import { isSidebarNavActive, type SidebarNavItem } from "@/components/app/app-sidebar";

/**
 * The phone bottom bar's More menu: a sheet that rises from the bottom. On top is who
 * is signed in and their plan (tap for Profile), then the Bills mode switch and Text
 * size, then every page the bar has no room for. The caller decides which pages those
 * are, so the sheet never repeats a bar item.
 */
export function MoreMenuSheet({
  open,
  onOpenChange,
  items,
  trigger,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: readonly SidebarNavItem[];
  trigger: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useUser();
  const displayName = user ? getAccountDisplayName(user) : "";
  const email = user?.email?.trim() ?? "";
  // Without a name the display name already is the email, so it is not repeated.
  const showEmail = Boolean(email) && displayName.toLowerCase() !== email.toLowerCase();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        className="max-h-[85dvh] overflow-y-auto rounded-t-2xl p-0"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {/* leading-none puts the title's middle level with the sheet's close button. */}
        <SheetHeader className="px-5 pb-3 pt-4 text-left">
          <SheetTitle className="text-base leading-none">More</SheetTitle>
        </SheetHeader>

        <div className="space-y-4 px-4 pb-5">
          {user ? (
            <Link
              href="/account/profile"
              onClick={() => onOpenChange(false)}
              className="flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-muted active:bg-muted"
            >
              <AccountAvatar user={user} size={48} />
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="min-w-0 truncate text-base font-semibold text-foreground">{displayName}</span>
                  <Suspense fallback={null}>
                    <CurrentPlanBadge />
                  </Suspense>
                </span>
                {showEmail ? <span className="block truncate text-sm text-muted-foreground">{email}</span> : null}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          ) : null}

          <div className="divide-y rounded-xl border bg-card">
            <div className="px-4 py-3">
              <BillsModeToggle className="justify-between gap-4" showHint />
            </div>
            <TextSizeControl className="px-4 py-3" />
          </div>

          {items.length > 0 ? (
            <nav aria-label="More pages" className="grid grid-cols-4 gap-x-1 gap-y-2">
              {items.map(({ href, label, icon: Icon, premium }) => {
                const active = isSidebarNavActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => onOpenChange(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center transition-colors",
                      active ? "text-primary" : "text-foreground hover:bg-muted active:bg-muted"
                    )}
                  >
                    <span
                      className={cn(
                        "relative flex h-12 w-12 items-center justify-center rounded-2xl",
                        active ? "bg-primary/15" : "bg-muted"
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden />
                      {premium ? (
                        <Gem className="absolute -right-1 -top-1 h-3.5 w-3.5 text-primary" aria-label="Premium" />
                      ) : null}
                    </span>
                    <span className="line-clamp-2 break-words text-xs font-medium leading-tight">{label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
