import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, TrendingUp, Wifi } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { APP_MODE_OPTIONS, type AppModeId } from "@shared/app-mode";
import { formatCurrencyWithPreferences } from "@shared/number-format";
import {
  SETUP_PREVIEW_SAMPLE,
  setupGreeting,
  setupPreviewDates,
  setupSettingsCopy,
  type SetupSettings,
} from "@shared/onboarding";
import {
  CURRENCY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  LANGUAGE_OPTIONS,
  NUMBER_GROUPING_OPTIONS,
  TIME_FORMAT_OPTIONS,
  formatDateWithPreferences,
  formatTimeWithPreferences,
} from "@shared/preferences";
import { detectRegionCurrency } from "@shared/region-currency";

import { Screen } from "@/components/app/screen";
import { OttoSays } from "@/components/mascot/otto-says";
import { SetupFooter } from "@/components/onboarding/setup-footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChoiceChipGrid } from "@/components/ui/choice-chip";
import { useThemeColors } from "@/hooks/use-theme";
import { savePreferences, type StoredSetupSettings } from "@/lib/api/preferences";
import { APP_NAME } from "@/lib/constants/app";
import { MASCOT_NAME } from "@/lib/constants/mascot";
import { SETUP_STEP_COUNT } from "@/lib/constants/onboarding";
import { queryKeys } from "@/lib/query/keys";
import { cn } from "@/lib/utils/cn";

const COPY = setupSettingsCopy(APP_NAME);

const MODE_ICONS: Record<AppModeId, typeof TrendingUp> = {
  full: TrendingUp,
  bills: Bell,
};

const CURRENCY_CHIPS = CURRENCY_OPTIONS.map((o) => ({
  value: o.value,
  label: `${o.symbol} ${o.value}`,
  accessibilityLabel: o.label,
}));

const shortChips = <T extends string>(options: readonly { value: T; label: string; short: string }[]) =>
  options.map((o) => ({ value: o.value, label: o.short, accessibilityLabel: o.label }));

/**
 * Setup step 1, the app's counterpart of the web's `SettingsStep`: the app mode and how
 * money, dates and times look, with a live preview. Saved on Continue.
 */
export function SettingsStep({ initial, onSaved }: { initial: StoredSetupSettings; onSaved: () => void }) {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<SetupSettings>(() => ({
    ...initial.settings,
    // Nobody has picked a currency yet: start from the phone's region.
    currency: initial.currencySaved
      ? initial.settings.currency
      : (detectRegionCurrency() ?? initial.settings.currency),
  }));
  const update = (patch: Partial<SetupSettings>) => setSettings((prev) => ({ ...prev, ...patch }));

  const mutation = useMutation({
    mutationFn: () => savePreferences(settings),
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.appMode(), settings.appMode);
      queryClient.setQueryData(queryKeys.setupSettings(), { settings, currencySaved: true });
      // Bills read the currency from the same column.
      void queryClient.invalidateQueries({ queryKey: queryKeys.bills() });
      onSaved();
    },
  });

  const { due } = setupPreviewDates();
  const dateChips = DATE_FORMAT_OPTIONS.map((o) => ({
    value: o.value,
    label: formatDateWithPreferences(due, { dateFormat: o.value, language: settings.language }),
    accessibilityLabel: o.label,
  }));

  return (
    <Screen title={COPY.title} subtitle={COPY.subtitle}>
      <OttoSays>{setupGreeting(MASCOT_NAME)}</OttoSays>

      <View className="gap-3">
        <Text accessibilityRole="header" className="text-base font-semibold text-foreground">
          {COPY.modeHeading}
        </Text>
        <View accessibilityRole="radiogroup" className="gap-3">
          {APP_MODE_OPTIONS.map((option) => (
            <ModeCard
              key={option.value}
              option={option}
              selected={option.value === settings.appMode}
              onPress={() => update({ appMode: option.value })}
            />
          ))}
        </View>
        <Text className="text-xs text-muted-foreground">{COPY.modeNote}</Text>
      </View>

      <Card className="gap-5 p-4">
        <View className="gap-0.5">
          <Text accessibilityRole="header" className="text-base font-semibold text-foreground">
            {COPY.formatsHeading}
          </Text>
          <Text className="text-sm text-muted-foreground">{COPY.formatsSubtitle}</Text>
        </View>

        <Field label="Currency">
          <ChoiceChipGrid
            options={CURRENCY_CHIPS}
            value={settings.currency}
            onChange={(currency) => update({ currency })}
            columns={4}
            accessibilityLabel="Currency"
          />
        </Field>
        <Field label="Date format">
          <ChoiceChipGrid
            options={dateChips}
            value={settings.dateFormat}
            onChange={(dateFormat) => update({ dateFormat })}
            columns={2}
            accessibilityLabel="Date format"
          />
        </Field>
        <Field label="Time format">
          <ChoiceChipGrid
            options={shortChips(TIME_FORMAT_OPTIONS)}
            value={settings.timeFormat}
            onChange={(timeFormat) => update({ timeFormat })}
            columns={2}
            accessibilityLabel="Time format"
          />
        </Field>
        <Field label="Number format">
          <ChoiceChipGrid
            options={shortChips(NUMBER_GROUPING_OPTIONS)}
            value={settings.numberGrouping}
            onChange={(numberGrouping) => update({ numberGrouping })}
            columns={2}
            accessibilityLabel="Number format"
          />
        </Field>
        <Field label="Language">
          <ChoiceChipGrid
            options={shortChips(LANGUAGE_OPTIONS)}
            value={settings.language}
            onChange={(language) => update({ language })}
            columns={2}
            accessibilityLabel="Language"
          />
        </Field>
      </Card>

      <SettingsPreview settings={settings} />

      {mutation.error ? (
        <Text accessibilityRole="alert" className="text-sm text-destructive">
          {`Your settings could not be saved. ${mutation.error.message}`}
        </Text>
      ) : null}

      <SetupFooter step={1} total={SETUP_STEP_COUNT}>
        <Button label="Continue" loading={mutation.isPending} onPress={() => mutation.mutate()} />
      </SetupFooter>
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-foreground">{label}</Text>
      {children}
    </View>
  );
}

function ModeCard({
  option,
  selected,
  onPress,
}: {
  option: (typeof APP_MODE_OPTIONS)[number];
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const Icon = MODE_ICONS[option.value];
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${option.label}. ${option.tagline}`}
      onPress={onPress}
      className={cn(
        "gap-2 rounded-lg border p-4 active:opacity-80",
        selected ? "border-primary bg-primary/5" : "border-border bg-card",
      )}
    >
      <View className="flex-row items-center justify-between">
        <Icon color={selected ? colors.primary : colors["muted-foreground"]} size={20} />
        {selected ? (
          <View className="h-5 w-5 items-center justify-center rounded-full bg-primary">
            <Check color={colors["primary-foreground"]} size={12} strokeWidth={3} />
          </View>
        ) : null}
      </View>
      <View className="gap-0.5">
        <Text className={cn("text-sm font-semibold", selected ? "text-primary" : "text-foreground")}>
          {option.label}
        </Text>
        <Text className="text-xs font-medium text-muted-foreground">{option.tagline}</Text>
      </View>
      <Text className="text-xs leading-relaxed text-muted-foreground">{option.includes.join(" • ")}</Text>
    </Pressable>
  );
}

function SettingsPreview({ settings }: { settings: SetupSettings }) {
  const colors = useThemeColors();
  const { due, reminder } = setupPreviewDates();
  return (
    <View className="gap-2" accessibilityLiveRegion="polite">
      <Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {COPY.previewHeading}
      </Text>
      <Card className="gap-3 p-4">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Wifi color={colors.primary} size={18} />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">{SETUP_PREVIEW_SAMPLE.billName}</Text>
            <Text className="text-xs text-muted-foreground">
              {`Due ${formatDateWithPreferences(due, settings)} • Reminder at ${formatTimeWithPreferences(reminder, settings)}`}
            </Text>
          </View>
          <Text className="text-base font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {formatCurrencyWithPreferences(SETUP_PREVIEW_SAMPLE.billAmount, settings)}
          </Text>
        </View>
        <View className="flex-row items-baseline justify-between gap-3 border-t border-border pt-3">
          <Text className="text-sm text-muted-foreground">{SETUP_PREVIEW_SAMPLE.monthLabel}</Text>
          <Text className="text-base font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {formatCurrencyWithPreferences(SETUP_PREVIEW_SAMPLE.monthTotal, settings)}
          </Text>
        </View>
      </Card>
    </View>
  );
}
