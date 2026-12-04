"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useNotifications } from "@/hooks/use-notifications";

/**
 * Notifications as an item in the account menu on phones, where the header has no
 * room for the bell. It shows the unread count in red, matching the dot on the avatar.
 */
export function NotificationsMenuItem() {
  const { unreadCount } = useNotifications();

  return (
    <DropdownMenuItem asChild className="min-h-9 px-2.5 text-sm [&_svg]:size-4">
      <Link href="/account/notifications" className="flex cursor-pointer items-center gap-2.5">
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
