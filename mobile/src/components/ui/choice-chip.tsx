import { Pressable, Text, View } from "react-native";

import { cn } from "@/lib/utils/cn";

type ChoiceChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Read out instead of `label`, e.g. "15th" for the chip showing "15". */
  accessibilityLabel?: string;
  className?: string;
};

/** One option in a group where exactly one is picked: a period, a month, a day. */
export function ChoiceChip({ label, selected, onPress, accessibilityLabel, className }: ChoiceChipProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={cn(
        "min-h-11 items-center justify-center rounded-lg border px-3 active:opacity-80",
        selected ? "border-primary bg-primary/10" : "border-hairline-strong bg-card",
        className,
      )}
    >
      <Text className={cn("text-center text-base font-medium", selected ? "text-primary" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

type ChoiceOption<T> = { value: T; label: string; accessibilityLabel?: string };

/**
 * A radio group laid out as an even grid: every chip the same width, and a short last
 * row keeps that width instead of stretching.
 */
export function ChoiceChipGrid<T extends string | number>({
  options,
  value,
  onChange,
  columns,
  accessibilityLabel,
}: {
  options: ChoiceOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  columns: number;
  accessibilityLabel: string;
}) {
  const rows: ChoiceOption<T>[][] = [];
  for (let i = 0; i < options.length; i += columns) rows.push(options.slice(i, i + columns));

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} className="gap-2">
      {rows.map((row, r) => (
        <View key={r} className="flex-row gap-2">
          {row.map((option) => (
            <ChoiceChip
              key={String(option.value)}
              label={option.label}
              accessibilityLabel={option.accessibilityLabel}
              selected={option.value === value}
              onPress={() => onChange(option.value)}
              className="flex-1 px-1"
            />
          ))}
          {Array.from({ length: columns - row.length }, (_, i) => (
            <View key={`spacer-${i}`} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}
