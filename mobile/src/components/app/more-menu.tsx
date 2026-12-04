import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { ArrowUpRight, ChevronRight, ShieldCheck } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { BillsModeToggle } from "@/components/app/bills-mode-toggle";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { ScreenSection } from "@/components/app/screen";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useUser } from "@/contexts/user-context";
import { useAppMode } from "@/hooks/use-app-mode";
import { useThemeColors } from "@/hooks/use-theme";
import { signOut } from "@/lib/api/auth";
import { APP_NAME, APP_VERSION } from "@/lib/constants/app";
import { MORE_MENU_WEB_PAGES } from "@/lib/constants/more-menu";
import { openWebPath } from "@/lib/utils/open-web";
import { getAvatarUrl, getDisplayName } from "@/lib/utils/user";

/**
 * What the More tab shows: the Bills mode switch on top, the pages the tab bar has no
 * room for, then the account. The sheet passes `onNavigate` so it can close before a
 * page or the browser opens; the full-screen route just runs the step.
 */
export function MoreMenu({ onNavigate }: { onNavigate: (go: () => void) => void }) {
  const { user } = useUser();
  const { isFeatureEnabled } = useAppMode();
  const colors = useThemeColors();
  const router = useRouter();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const displayName = getDisplayName(user);
  const avatarUrl = getAvatarUrl(user);
  const webPages = MORE_MENU_WEB_PAGES.filter((page) => !page.feature || isFeatureEnabled(page.feature));

  const handleSignOut = async () => {
    setSigningOut(true);
    // `UserProvider` clears the query cache and the root stack returns to sign-in.
    await signOut();
  };

  return (
    <View className="gap-6">
      <BillsModeToggle />

      <ScreenSection title={`${APP_NAME} on the web`}>
        <View className="-mx-1 flex-row flex-wrap">
          {webPages.map(({ label, path, icon: Icon }) => (
            <Pressable
              key={path}
              accessibilityRole="link"
              accessibilityLabel={label}
              accessibilityHint="Opens in your browser"
              onPress={() => onNavigate(() => void openWebPath(path))}
              className="w-1/4 items-center gap-1.5 rounded-lg px-1 py-2.5 active:bg-muted"
            >
              <View className="h-12 w-12 items-center justify-center rounded-2xl bg-muted">
                <Icon color={colors.foreground} size={20} />
                <View className="absolute -right-1 -top-1 h-4 w-4 items-center justify-center rounded-full bg-background">
                  <ArrowUpRight color={colors["muted-foreground"]} size={12} />
                </View>
              </View>
              <Text className="text-center text-xs font-medium leading-tight text-foreground" numberOfLines={2}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScreenSection>

      <ScreenSection title="Account">
        <Card>
          <View className="flex-row items-center gap-4 border-b border-border p-4">
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={{ width: 48, height: 48, borderRadius: 24 }}
                accessible={false}
              />
            ) : (
              <View className="h-12 w-12 items-center justify-center rounded-full bg-accent">
                <Text className="text-lg font-semibold text-accent-foreground">
                  {displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View className="flex-1 gap-0.5">
              <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
                {displayName}
              </Text>
              <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                {user?.email}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate(() => router.push("/security"))}
            className="flex-row items-center gap-3 p-4 active:opacity-70"
          >
            <ShieldCheck color={colors.primary} size={20} />
            <View className="flex-1 gap-0.5">
              <Text className="text-base font-medium text-foreground">Security</Text>
              <Text className="text-xs text-muted-foreground">Two-step verification for password sign-ins.</Text>
            </View>
            <ChevronRight color={colors["muted-foreground"]} size={18} />
          </Pressable>
        </Card>
      </ScreenSection>

      <View className="gap-3">
        <Button label="Sign out" variant="outline" onPress={() => setConfirmingSignOut(true)} />
        <Text className="text-center text-xs text-muted-foreground">
          {APP_NAME} • version {APP_VERSION}
        </Text>
      </View>

      <ConfirmDialog
        open={confirmingSignOut}
        title="Sign out?"
        description={`You can sign back in to ${APP_NAME} with Google, an emailed link or your password.`}
        confirmLabel="Sign out"
        destructive
        loading={signingOut}
        onConfirm={handleSignOut}
        onCancel={() => setConfirmingSignOut(false)}
      />
    </View>
  );
}
