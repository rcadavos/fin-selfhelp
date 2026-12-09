import { X } from "lucide-react-native";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useThemeColors } from "@/hooks/use-theme";
import { SNACKBAR_AUTO_DISMISS_MS, SNACKBAR_VARIANTS, type SnackbarVariant } from "@/lib/constants/snackbar";
import { cn } from "@/lib/utils/cn";

type SnackbarMessage = { id: number; message: string; variant: SnackbarVariant };

type SnackbarContextValue = {
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
  showInfo: (message: string) => void;
};

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

const USE_NATIVE_DRIVER = Platform.OS !== "web";
const ENTER_MS = 220;
const LEAVE_MS = 180;
/** It slides down from this far above its place as it fades in. */
const ENTER_OFFSET = -16;

let nextId = 0;

/** Short messages after an action, such as "Rent is marked as paid.", the web's `useSnackbar()`. */
export function useSnackbar() {
  const ctx = useContext(SnackbarContext);
  if (!ctx) throw new Error("useSnackbar must be used within SnackbarProvider");
  return ctx;
}

/**
 * Shows snackbars at the top of the screen, below the status bar and clear of the tab bar
 * and the keyboard, the counterpart of the web's `src/components/ui/snackbar-provider.tsx`.
 * Each leaves after a few seconds or when its × is tapped. It sits over the navigator, so a
 * `<Modal>` (such as `ConfirmDialog`) covers it: close the modal before showing one.
 */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<SnackbarMessage[]>([]);

  const add = useCallback((message: string, variant: SnackbarVariant) => {
    const id = ++nextId;
    setMessages((prev) => [...prev, { id, message, variant }]);
    AccessibilityInfo.announceForAccessibility(message);
  }, []);

  const remove = useCallback((id: number) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const value = useMemo<SnackbarContextValue>(
    () => ({
      showError: (message) => add(message, "error"),
      showSuccess: (message) => add(message, "success"),
      showInfo: (message) => add(message, "info"),
    }),
    [add],
  );

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      <View
        // Taps between and around the snackbars reach the screen underneath.
        style={{ pointerEvents: "box-none", paddingTop: insets.top + 8 }}
        className="absolute inset-x-0 top-0 items-center gap-2 px-4"
      >
        {messages.map((item) => (
          <SnackbarItem key={item.id} item={item} onRemove={remove} />
        ))}
      </View>
    </SnackbarContext.Provider>
  );
}

function SnackbarItem({ item, onRemove }: { item: SnackbarMessage; onRemove: (id: number) => void }) {
  const colors = useThemeColors();
  const [progress] = useState(() => new Animated.Value(0));
  const leaving = useRef(false);
  const variant = SNACKBAR_VARIANTS[item.variant];

  const dismiss = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(progress, {
      toValue: 0,
      duration: LEAVE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(() => onRemove(item.id));
  }, [progress, onRemove, item.id]);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: ENTER_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    const timer = setTimeout(dismiss, SNACKBAR_AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [progress, dismiss]);

  return (
    <Animated.View
      accessibilityRole="alert"
      style={{
        width: "100%",
        maxWidth: 448,
        // Opaque, so the screen never shows through; the kind's tint sits on top of it. It also
        // gives Android's elevation a surface to cast the shadow from.
        backgroundColor: colors.popover,
        borderRadius: 6,
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [ENTER_OFFSET, 0] }) }],
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
      }}
    >
      <View className={cn("flex-row items-center gap-3 rounded-lg border py-2 pl-4 pr-2", variant.container)}>
        <Text className={cn("flex-1 py-1 text-sm font-medium", variant.label)}>{item.message}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          hitSlop={8}
          onPress={dismiss}
          className="h-8 w-8 items-center justify-center rounded-md active:opacity-60"
        >
          <X color={colors[variant.icon]} size={16} />
        </Pressable>
      </View>
    </Animated.View>
  );
}
