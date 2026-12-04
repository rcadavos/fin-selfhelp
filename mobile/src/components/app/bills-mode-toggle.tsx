import { useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";

import { BILLS_MODE_CONFIRM_COPY, BILLS_MODE_TOGGLE_COPY } from "@shared/app-mode";

import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { Card } from "@/components/ui/card";
import { useAppMode } from "@/hooks/use-app-mode";
import { useThemeColors } from "@/hooks/use-theme";

/**
 * The Bills mode switch at the top of the More menu, the app's counterpart of the web's
 * `BillsModeToggle`. Turning it on asks first, with the web's words, because it hides
 * the Accounts tab and pauses auto-debit; turning it off just brings them back.
 */
export function BillsModeToggle() {
  const colors = useThemeColors();
  const { isBillsMode, setMode, saving, error, clearError } = useAppMode();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const hint = isBillsMode ? BILLS_MODE_TOGGLE_COPY.turnOffHint : BILLS_MODE_TOGGLE_COPY.turnOnHint;

  function handleChange(next: boolean) {
    clearError();
    if (next) {
      setConfirmOpen(true);
      return;
    }
    setMode("full");
  }

  return (
    <Card>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={BILLS_MODE_TOGGLE_COPY.label}
        accessibilityHint={hint}
        accessibilityState={{ checked: isBillsMode, busy: saving, disabled: saving }}
        disabled={saving}
        onPress={() => handleChange(!isBillsMode)}
        className="flex-row items-center gap-4 p-4 active:opacity-70"
      >
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-medium text-foreground">{BILLS_MODE_TOGGLE_COPY.label}</Text>
          <Text className="text-xs text-muted-foreground">{hint}</Text>
        </View>
        <Switch
          // The row carries the label and state; the switch alone would be announced twice.
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          value={isBillsMode}
          disabled={saving}
          onValueChange={handleChange}
          trackColor={{ false: colors["hairline-strong"], true: colors.primary }}
          thumbColor={colors.card}
          ios_backgroundColor={colors["hairline-strong"]}
        />
      </Pressable>
      {error ? (
        <Text accessibilityRole="alert" className="border-t border-border px-4 py-3 text-sm text-destructive">
          {`Bills mode could not be saved. ${error}`}
        </Text>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title={BILLS_MODE_CONFIRM_COPY.title}
        description={BILLS_MODE_CONFIRM_COPY.description}
        confirmLabel={BILLS_MODE_CONFIRM_COPY.confirmLabel}
        cancelLabel={BILLS_MODE_CONFIRM_COPY.cancelLabel}
        onConfirm={() => {
          setConfirmOpen(false);
          setMode("bills");
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </Card>
  );
}
