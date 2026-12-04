import { X } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MoreMenu } from "@/components/app/more-menu";
import { ThemeScope } from "@/components/app/theme-root";
import { useThemeColors } from "@/hooks/use-theme";

const USE_NATIVE_DRIVER = Platform.OS !== "web";
const OPEN_MS = 260;
const CLOSE_MS = 200;
/** A drag down the handle past this many points, or flicked faster than this, closes it. */
const DISMISS_DISTANCE = 80;
const DISMISS_VELOCITY = 0.8;

/**
 * The More tab's panel: it rises from the bottom over the tabs instead of opening a
 * screen, like the More menu on the web's phone layout. Close it with the backdrop, the
 * ×, the back button, or by dragging the handle down.
 */
export function MoreMenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { height: windowHeight } = useWindowDimensions();
  // 0 = off screen, 1 = fully up. `drag` adds the finger's pull on top of that.
  const [progress] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));
  // iOS only: a page or the browser to open once the modal is gone (see `close`).
  const [afterDismiss, setAfterDismiss] = useState<(() => void) | null>(null);

  const close = useCallback(
    (after?: () => void) => {
      Animated.timing(progress, {
        toValue: 0,
        duration: CLOSE_MS,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start(() => {
        // iOS cannot show the browser over a modal that is still leaving, so it waits for `onDismiss`.
        if (after && Platform.OS === "ios") setAfterDismiss(() => after);
        onClose();
        if (after && Platform.OS !== "ios") setTimeout(after, 0);
      });
    },
    [progress, onClose],
  );

  const handleDismiss = () => {
    setAfterDismiss(null);
    afterDismiss?.();
  };

  const handleShow = () => {
    setAfterDismiss(null);
    progress.setValue(0);
    drag.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: OPEN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const dragHandle = useMemo(() => {
    const settle = () =>
      Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: USE_NATIVE_DRIVER }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_event, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_event, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_event, g) => {
        if (g.dy > DISMISS_DISTANCE || g.vy > DISMISS_VELOCITY) close();
        else settle();
      },
      onPanResponderTerminate: settle,
    });
  }, [drag, close]);

  const translateY = Animated.add(
    progress.interpolate({ inputRange: [0, 1], outputRange: [windowHeight, 0] }),
    drag,
  );

  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onShow={handleShow}
      onDismiss={handleDismiss}
      onRequestClose={() => close()}
    >
      <ThemeScope>
        <View className="flex-1 justify-end">
          <Animated.View
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, opacity: progress }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close menu"
              onPress={() => close()}
              className="flex-1 bg-black/50"
            />
          </Animated.View>

          <Animated.View accessibilityViewIsModal style={{ transform: [{ translateY }] }}>
            {/* The height cap sits here so the menu below scrolls instead of running off the top. */}
            <View
              style={{ maxHeight: windowHeight * 0.88 }}
              className="w-full max-w-2xl self-center overflow-hidden rounded-t-2xl border border-b-0 border-border bg-background"
            >
              <View {...dragHandle.panHandlers} className="px-4 pb-3 pt-2.5">
                <View className="mb-2 h-1 w-10 self-center rounded-full bg-hairline-strong" />
                <View className="flex-row items-center justify-between">
                  <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">
                    More
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    hitSlop={12}
                    onPress={() => close()}
                    className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70"
                  >
                    <X color={colors["muted-foreground"]} size={18} />
                  </Pressable>
                </View>
              </View>
              <ScrollView
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 20 }}
                showsVerticalScrollIndicator={false}
              >
                <MoreMenu onNavigate={close} />
              </ScrollView>
            </View>
          </Animated.View>
        </View>
      </ThemeScope>
    </Modal>
  );
}
