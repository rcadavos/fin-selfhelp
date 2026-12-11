import { useMutation } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { FIX_OPTIONS } from "@shared/onboarding";

import { Screen } from "@/components/app/screen";
import { SetupFooter } from "@/components/onboarding/setup-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@/contexts/user-context";
import { useThemeColors } from "@/hooks/use-theme";
import { completeOnboarding } from "@/lib/api/onboarding";
import { SETUP_STEP_COUNT } from "@/lib/constants/onboarding";
import { cn } from "@/lib/utils/cn";
import { getProfileName } from "@/lib/utils/user";

/**
 * Setup step 2: the user's name and what they want to fix, the web's Profile step without
 * goals. Finishing or skipping marks setup done, and the root stack moves on to the tabs.
 */
export function ProfileStep({ onBack }: { onBack: () => void }) {
  const { user } = useUser();
  const [name, setName] = useState(() => getProfileName(user));
  const [fixes, setFixes] = useState<string[]>([]);

  const mutation = useMutation({ mutationFn: completeOnboarding });
  const busy = mutation.isPending;

  const toggleFix = (id: string) =>
    setFixes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <Screen title="A little about you" subtitle="Let's personalize your experience. This only takes a minute.">
      <Input
        label="Your name"
        placeholder="e.g. Alex"
        value={name}
        onChangeText={setName}
        autoComplete="name"
        textContentType="name"
        returnKeyType="done"
      />

      <View className="gap-2">
        <Text className="text-sm font-medium text-foreground">What do you want to fix?</Text>
        {FIX_OPTIONS.map((option) => (
          <FixChip
            key={option.id}
            label={option.label}
            selected={fixes.includes(option.id)}
            onPress={() => toggleFix(option.id)}
          />
        ))}
      </View>

      {mutation.error ? (
        <Text accessibilityRole="alert" className="text-sm text-destructive">
          {`Setup could not be finished. ${mutation.error.message}`}
        </Text>
      ) : null}

      <SetupFooter step={2} total={SETUP_STEP_COUNT}>
        <Button
          label="Finish"
          loading={busy && mutation.variables?.fullName !== undefined}
          disabled={busy}
          onPress={() => mutation.mutate({ fullName: name, fixes })}
        />
        <View className="flex-row gap-3">
          <Button label="Back" variant="ghost" disabled={busy} onPress={onBack} className="flex-1" />
          <Button
            label="Skip for now"
            variant="ghost"
            loading={busy && mutation.variables?.fullName === undefined}
            disabled={busy}
            onPress={() => mutation.mutate({})}
            className="flex-1"
          />
        </View>
      </SetupFooter>
    </Screen>
  );
}

function FixChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      className={cn(
        "min-h-12 flex-row items-center gap-2 rounded-lg border px-3 active:opacity-80",
        selected ? "border-primary bg-primary/10" : "border-hairline-strong bg-card",
      )}
    >
      <CircleCheck color={selected ? colors.primary : colors["hairline-strong"]} size={18} />
      <Text className={cn("flex-1 text-base", selected ? "font-medium text-primary" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}
