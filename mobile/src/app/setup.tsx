import { useSuspenseQuery } from "@tanstack/react-query";
import { Suspense, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProfileStep } from "@/components/onboarding/profile-step";
import { SettingsStep } from "@/components/onboarding/settings-step";
import { Skeleton } from "@/components/ui/skeleton";
import { setupSettingsQueryOptions } from "@/lib/query/setup";

export { RouteErrorBoundary as ErrorBoundary } from "@/components/app/route-error-boundary";

/**
 * First-run setup for accounts that have not finished it (`onboarding_complete`), the
 * app's counterpart of the web's `/setup`. The root stack shows only this screen until
 * the profile step marks setup done.
 */
export default function SetupScreen() {
  return (
    <Suspense fallback={<SetupSkeleton />}>
      <SetupFlow />
    </Suspense>
  );
}

function SetupFlow() {
  const { data } = useSuspenseQuery(setupSettingsQueryOptions());
  const [step, setStep] = useState<"settings" | "profile">("settings");

  if (step === "profile") return <ProfileStep onBack={() => setStep("settings")} />;
  return <SettingsStep initial={data} onSaved={() => setStep("profile")} />;
}

function SetupSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityLabel="Loading your settings"
      className="flex-1 gap-6 bg-background px-4"
      style={{ paddingTop: insets.top + 16 }}
    >
      <Skeleton className="h-9 w-3/4" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-72 w-full" />
    </View>
  );
}
