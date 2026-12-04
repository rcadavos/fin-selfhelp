"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import { ThemeToggle } from "@/components/theme-toggle";
import { AccountDropdownMenu } from "@/components/app/account-dropdown-menu";
import { AccountAvatar } from "@/components/app/account-avatar";
import { SiteLogo } from "@/components/app/site-logo";
import { MobileSearch } from "@/components/app/app-search";

export function AppHeader({ className }: { className?: string }) {
  const { user, loading } = useUser();
  const showAuthenticatedHeader = Boolean(user) || loading;
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  // Notifications live in the account menu here, so the avatar carries the unread dot.
  const { unreadCount } = useNotifications();

  return (
    <header
      className={cn(
        "relative sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60",
        showAuthenticatedHeader && "md:hidden",
        className
      )}
    >
      {/* ── Search mode ── */}
      {isSearchOpen && showAuthenticatedHeader ? (
        <MobileSearch onClose={() => setIsSearchOpen(false)} />
      ) : (
        <div className="flex h-14 w-full items-center gap-2 px-4 sm:px-5">

          {/* Left: Logo. When the buttons leave too little room (a narrow phone, or
              a larger text size), the wordmark wraps onto a second line that the
              fixed height clips, leaving the mark alone instead of the row overflowing. */}
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href={showAuthenticatedHeader ? "/dashboard" : "/"}
              aria-label="Home"
              className="flex min-w-0 items-center"
            >
              <SiteLogo className="h-10 min-w-0 flex-wrap content-start overflow-hidden" />
              <span className="sr-only">Omnitrak</span>
            </Link>
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Right: Search → Theme → Account. Notifications and Text size are in the account menu. */}
          <div className="flex shrink-0 items-center gap-1">
            {showAuthenticatedHeader ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Search"
                >
                  <Search className="h-5 w-5" />
                </button>
                <ThemeToggle />
                {loading ? (
                  <span className="inline-block h-10 w-10 shrink-0 rounded-full bg-muted/80" aria-hidden />
                ) : (
                  <AccountDropdownMenu
                    user={user!}
                    align="end"
                    withHeaderTools
                    trigger={
                      <Button
                        variant="ghost"
                        className="h-10 w-10 shrink-0 rounded-full p-0 hover:bg-muted focus-visible:bg-muted focus-visible:ring-1 focus-visible:ring-border focus-visible:ring-offset-0"
                        aria-label={
                          unreadCount > 0
                            ? `Account menu, ${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                            : "Account menu"
                        }
                      >
                        <AccountAvatar user={user!} size={32} showDot={unreadCount > 0} />
                      </Button>
                    }
                  />
                )}
              </>
            ) : (
              <>
                <ThemeToggle />
                <Link href="/login" className="text-sm font-medium text-foreground">
                  Log in
                </Link>
                <Button asChild size="sm" className="cursor-pointer">
                  <Link href="/signup">Sign up</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
