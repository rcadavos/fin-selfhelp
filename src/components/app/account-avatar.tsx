"use client";

import { useState } from "react";
import Image from "next/image";
import { User as UserIcon } from "lucide-react";
import { getAccountAvatarUrl } from "@/components/app/account-dropdown-menu";
import { cn } from "@/lib/utils";

/**
 * The account's round photo, or a person icon when it has none or the photo
 * fails to load. `showDot` adds a red dot in the corner, which the phone header
 * uses to say there are unread notifications.
 */
export function AccountAvatar({
  user,
  size = 32,
  showDot = false,
  className,
}: {
  user: { user_metadata?: Record<string, unknown> };
  /** In px at the default text size; it is set in rem so it grows with the text size. */
  size?: number;
  showDot?: boolean;
  className?: string;
}) {
  const avatarUrl = getAccountAvatarUrl(user);
  // Remember which URL failed, so a new photo gets its own chance to load.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(avatarUrl) && avatarUrl !== failedUrl;
  const rem = `${size / 16}rem`;

  return (
    <span
      className={cn("relative inline-flex shrink-0", className)}
      style={{ width: rem, height: rem }}
    >
      <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-primary/15 text-primary">
        {showImage ? (
          <Image
            src={avatarUrl!}
            alt=""
            width={size}
            height={size}
            unoptimized
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(avatarUrl)}
          />
        ) : (
          <UserIcon className="h-1/2 w-1/2" aria-hidden />
        )}
      </span>
      {showDot ? (
        // The ring cuts the dot out of the photo so it stands out on any picture.
        <span
          className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-destructive ring-2 ring-background"
          aria-hidden
        />
      ) : null}
    </span>
  );
}
