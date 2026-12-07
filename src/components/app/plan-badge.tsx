"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { subscriptionStatusQueryOptions } from "@/lib/query/subscription-user";
import { cn } from "@/lib/utils";

type PlanAccess = { hasPremiumAccess?: boolean; hasProAccess?: boolean } | null | undefined;
type PlanTier = "premium" | "pro" | "free";

const PLAN_LABEL: Record<PlanTier, string> = { premium: "Premium", pro: "Pro", free: "Free" };

/** `onPrimary` is for the green header of the account menu, where the usual Premium pill would vanish. */
const PLAN_TONE: Record<"default" | "onPrimary", Record<PlanTier, string>> = {
  default: {
    premium: "bg-primary text-primary-foreground ring-primary/30",
    pro: "bg-primary/10 text-primary ring-primary/30",
    free: "bg-muted text-muted-foreground ring-border",
  },
  onPrimary: {
    premium: "bg-primary-foreground text-primary ring-primary-foreground",
    pro: "bg-white/20 text-primary-foreground ring-white/40",
    free: "bg-black/15 text-primary-foreground ring-white/25",
  },
};

function planTier(status: PlanAccess): PlanTier {
  return status?.hasPremiumAccess ? "premium" : status?.hasProAccess ? "pro" : "free";
}

/** The account's plan as a small pill: Premium, Pro or Free. Free until the status loads. */
export function PlanBadge({
  status,
  tone = "default",
  className,
}: {
  status: PlanAccess;
  tone?: "default" | "onPrimary";
  className?: string;
}) {
  const tier = planTier(status);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none ring-1",
        PLAN_TONE[tone][tier],
        className
      )}
    >
      {PLAN_LABEL[tier]}
    </span>
  );
}

/**
 * `PlanBadge` for the signed-in user, loading the status itself. It suspends, so wrap it
 * in `<Suspense>`; it is only used inside menus that mount when opened, never on the server.
 */
export function CurrentPlanBadge(props: { tone?: "default" | "onPrimary"; className?: string }) {
  const { data: status } = useSuspenseQuery(subscriptionStatusQueryOptions());
  return <PlanBadge status={status} {...props} />;
}
