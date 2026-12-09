"use client";

import { Bell, Check, ChevronRight, Loader2, TrendingUp, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { OttoSays } from "@/components/mascot/otto-says";
import { APP_MODE_OPTIONS, type AppModeId } from "@/lib/constants/app-mode";
import { MASCOT_NAME } from "@/lib/constants/mascot";
import {
  SETUP_PREVIEW_SAMPLE,
  type SetupSettings,
  setupGreeting,
  setupPreviewDates,
  setupSettingsCopy,
} from "@/lib/constants/onboarding";
import {
  CURRENCY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  LANGUAGE_OPTIONS,
  NUMBER_GROUPING_OPTIONS,
  TIME_FORMAT_OPTIONS,
  formatCurrencyWithPreferences,
  formatDateWithPreferences,
  formatTimeWithPreferences,
} from "@/lib/user-preferences";
import { cn } from "@/lib/utils";

const COPY = setupSettingsCopy("OmniTrak");

const MODE_ICONS: Record<AppModeId, typeof TrendingUp> = {
  full: TrendingUp,
  bills: Bell,
};

interface SettingsStepProps {
  /** `null` while the stored preferences load; the step shows a placeholder meanwhile. */
  settings: SetupSettings | null;
  onChange: (patch: Partial<SetupSettings>) => void;
  onNext: () => void;
  stepCount: number;
  isPending: boolean;
}

/** Setup step 1: the app mode and how money, dates and times look, with a live preview. */
export function SettingsStep({ settings, onChange, onNext, stepCount, isPending }: SettingsStepProps) {
  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{COPY.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-[15px]">{COPY.subtitle}</p>
        <OttoSays face className="mt-4">
          {setupGreeting(MASCOT_NAME)}
        </OttoSays>
      </div>

      {settings ? (
        <>
          <ModeSection mode={settings.appMode} onSelect={(appMode) => onChange({ appMode })} />
          <FormatsSection settings={settings} onChange={onChange} />
          <SettingsPreview settings={settings} />
        </>
      ) : (
        <div className="space-y-7" aria-busy="true" aria-label="Loading your settings">
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
          </div>
          <Skeleton className="h-80" />
          <Skeleton className="h-28" />
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-center text-sm text-muted-foreground sm:text-left">
          Step 1 of {stepCount}
        </p>
        <Button type="button" onClick={onNext} disabled={isPending || !settings} className="sm:min-w-40">
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Continue
          {isPending ? null : <ChevronRight className="ml-1 h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}

function ModeSection({ mode, onSelect }: { mode: AppModeId; onSelect: (mode: AppModeId) => void }) {
  return (
    <section className="space-y-3" aria-labelledby="setup-mode-heading">
      <h2 id="setup-mode-heading" className="text-base font-semibold">{COPY.modeHeading}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {APP_MODE_OPTIONS.map((option) => {
          const selected = option.value === mode;
          const Icon = MODE_ICONS[option.value];
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onSelect(option.value)}
              aria-pressed={selected}
              className={cn(
                "relative flex flex-col gap-2 surface border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card hover:bg-muted",
              )}
            >
              {selected && (
                <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
              )}
              <Icon className={cn("h-5 w-5", selected ? "text-primary" : "text-muted-foreground")} aria-hidden />
              <span className="pr-7">
                <span className={cn("block text-sm font-semibold", selected && "text-primary")}>{option.label}</span>
                <span className="block text-xs font-medium text-muted-foreground">{option.tagline}</span>
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">{option.includes.join(" • ")}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{COPY.modeNote}</p>
    </section>
  );
}

function FormatsSection({
  settings,
  onChange,
}: {
  settings: SetupSettings;
  onChange: (patch: Partial<SetupSettings>) => void;
}) {
  return (
    <section className="surface space-y-5 border bg-card p-4 sm:p-5" aria-labelledby="setup-formats-heading">
      <div>
        <h2 id="setup-formats-heading" className="text-base font-semibold">{COPY.formatsHeading}</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{COPY.formatsSubtitle}</p>
      </div>

      <div className="space-y-2">
        <p id="setup-currency-label" className="text-sm font-medium">Currency</p>
        <div role="group" aria-labelledby="setup-currency-label" className="flex flex-wrap gap-2">
          {CURRENCY_OPTIONS.map((option) => {
            const selected = option.value === settings.currency;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange({ currency: option.value })}
                aria-pressed={selected}
                aria-label={option.label}
                className={cn(
                  "flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-foreground hover:bg-muted",
                )}
              >
                <span className="font-semibold">{option.symbol}</span>
                {option.value}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="setup-date-format">Date format</Label>
        <Select
          value={settings.dateFormat}
          onValueChange={(v) => onChange({ dateFormat: v as SetupSettings["dateFormat"] })}
        >
          <SelectTrigger id="setup-date-format" className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DATE_FORMAT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-5 sm:grid-cols-3 sm:gap-4">
        <SegmentedChoice
          label="Time format"
          value={settings.timeFormat}
          options={TIME_FORMAT_OPTIONS}
          onChange={(timeFormat) => onChange({ timeFormat })}
        />
        <SegmentedChoice
          label="Number format"
          value={settings.numberGrouping}
          options={NUMBER_GROUPING_OPTIONS}
          onChange={(numberGrouping) => onChange({ numberGrouping })}
        />
        <SegmentedChoice
          label="Language"
          value={settings.language}
          options={LANGUAGE_OPTIONS}
          onChange={(language) => onChange({ language })}
        />
      </div>
    </section>
  );
}

/** A two-way (or few-way) switch: one choice always picked, each shown by its short sample. */
function SegmentedChoice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string; short: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div role="group" aria-label={label} className="flex gap-1 rounded-md border bg-muted p-1">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={selected}
              aria-label={option.label}
              className={cn(
                "min-h-9 flex-1 whitespace-nowrap rounded px-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.short}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SettingsPreview({ settings }: { settings: SetupSettings }) {
  const { due, reminder } = setupPreviewDates();
  return (
    <section className="space-y-2" aria-labelledby="setup-preview-heading" aria-live="polite">
      <p id="setup-preview-heading" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {COPY.previewHeading}
      </p>
      <div className="surface space-y-3 border bg-card p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10">
            <Wifi className="h-[18px] w-[18px] text-primary" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{SETUP_PREVIEW_SAMPLE.billName}</p>
            <p className="text-xs text-muted-foreground">
              Due {formatDateWithPreferences(due, settings)} • Reminder at {formatTimeWithPreferences(reminder, settings)}
            </p>
          </div>
          <p className="whitespace-nowrap text-[15px] font-semibold tabular-nums">
            {formatCurrencyWithPreferences(SETUP_PREVIEW_SAMPLE.billAmount, settings)}
          </p>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t pt-3">
          <p className="text-[13px] text-muted-foreground">{SETUP_PREVIEW_SAMPLE.monthLabel}</p>
          <p className="whitespace-nowrap text-[15px] font-semibold tabular-nums">
            {formatCurrencyWithPreferences(SETUP_PREVIEW_SAMPLE.monthTotal, settings)}
          </p>
        </div>
      </div>
    </section>
  );
}
