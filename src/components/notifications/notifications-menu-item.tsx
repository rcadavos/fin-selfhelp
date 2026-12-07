"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useNotifications } from "@/hooks/use-notifications";

/**
 * Notifications as an item in the account menu on phones, where the header has no
 * room for the bell. It shows the unread count in red, matching the dot on the avatar.
 */
export function NotificationsMenuItem({ className }: { className?: string }) {
  const { unreadCount } = useNotifications();

  return (
    // The account menu passes its row class, so this row matches the others' height.
    <DropdownMenuItem asChild className={className}>
      <Link href="/account/notifications">
        <Bell className="h-4 w-4 shrink-0" aria-hidden />
        <span className="flex-1">Notifications</span>
        {unreadCount > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold leading-none tabular-nums text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
            <span className="sr-only"> unread</span>
          </span>
        ) : null}
      </Link>
    </DropdownMenuItem>
  );
}
