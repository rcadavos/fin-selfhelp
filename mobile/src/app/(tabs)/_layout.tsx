import { Tabs } from "expo-router";
import { Ellipsis, LayoutDashboard, Receipt, Wallet } from "lucide-react-native";
import { Suspense, useState } from "react";
import { View } from "react-native";

import { MoreMenuSheet } from "@/components/app/more-menu-sheet";
import { useAppMode } from "@/hooks/use-app-mode";
import { useThemeColors } from "@/hooks/use-theme";

export { RouteErrorBoundary as ErrorBoundary } from "@/components/app/route-error-boundary";

export default function TabsLayout() {
  // Which tabs show depends on the app mode, so it loads before the tab bar draws.
  return (
    <Suspense fallback={<View className="flex-1 bg-background" />}>
      <TabsNavigator />
    </Suspense>
  );
}

function TabsNavigator() {
  const colors = useThemeColors();
  const { isFeatureEnabled } = useAppMode();
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors["muted-foreground"],
          tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
          tabBarLabelStyle: { fontSize: 11, fontWeight: "500" },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="bills"
          options={{
            title: "Bills",
            tabBarIcon: ({ color, size }) => <Receipt color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="accounts"
          options={{
            title: "Accounts",
            // Bills mode hides the tab; the screen itself sends anyone who still lands there home.
            href: isFeatureEnabled("accounts") ? undefined : null,
            tabBarIcon: ({ color, size }) => <Wallet color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: "More",
            tabBarIcon: ({ color, size }) => <Ellipsis color={color} size={size} />,
          }}
          listeners={{
            // More opens the panel over the current tab instead of switching to its screen.
            tabPress: (event) => {
              event.preventDefault();
              setMoreOpen(true);
            },
          }}
        />
      </Tabs>

      <MoreMenuSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </>
  );
}
