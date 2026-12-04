"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gem } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BillsModeToggle } from "@/components/app/bills-mode-toggle";
import { isSidebarNavActive, type SidebarNavItem } from "@/components/app/app-sidebar";

/**
 * The phone bottom bar's More menu: a sheet that rises from the bottom with the Bills
 * mode switch on top and, below it, every page the bar has no room for. The caller
 * decides which pages those are, so the sheet never repeats a bar item.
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
          <div className="rounded-xl border bg-card px-4 py-3">
            <BillsModeToggle className="justify-between gap-4" showHint />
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
