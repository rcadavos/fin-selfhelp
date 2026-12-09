import "@/global.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { SnackbarProvider } from "@/components/app/snackbar-provider";
import { ThemeRoot } from "@/components/app/theme-root";
import { UserProvider, useUser } from "@/contexts/user-context";
import { queryClient } from "@/lib/query/query-client";
import { isOnboardingComplete } from "@/lib/utils/user";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <ThemeRoot>
          <SnackbarProvider>
            <RootNavigator />
          </SnackbarProvider>
        </ThemeRoot>
      </UserProvider>
    </QueryClientProvider>
  );
}

function RootNavigator() {
  const { user, loading } = useUser();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  // The splash screen stays up until the stored session is read, so there is no signed-out flash.
  if (loading) return null;

  // A new account sees setup first, as the web sends it to /setup; finishing it updates
  // the user's metadata, and the stack swaps to the tabs.
  const needsSetup = !!user && !isOnboardingComplete(user);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!user && !needsSetup}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="security" />
        <Stack.Screen name="bills/new" />
        <Stack.Screen name="bills/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={needsSetup}>
        <Stack.Screen name="setup" />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      {/* Reachable signed in or out: a sign-in link can be opened in either state. */}
      <Stack.Screen name="auth/callback" />
    </Stack>
  );
}
