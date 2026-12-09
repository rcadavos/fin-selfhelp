/**
 * The setup flow new accounts go through, shared by the web wizard (`/setup`) and the
 * mobile app's setup screen (`@shared/onboarding`): no runtime package imports,
 * relative imports only.
 */

import type { AppModeId } from "./app-mode";
import type { DisplayPreferences } from "./preferences";

/** What the first setup step picks: the app mode plus how dates, times and money look. */
export type SetupSettings = DisplayPreferences & { appMode: AppModeId };

/** `user_metadata.onboarding_complete`, set when the user finishes or skips the profile step. */
export const ONBOARDING_COMPLETE_KEY = "onboarding_complete";

/** The first setup step's words. The product name is passed in: the app reads it from `APP_NAME`. */
export function setupSettingsCopy(appName: string) {
  return {
    stepLabel: "Settings",
    title: `Make ${appName} yours`,
    subtitle:
      "Choose what you want to track and how money and dates should look. You can change any of this later in Settings.",
    modeHeading: `How do you want to use ${appName}?`,
    modeNote: "Nothing is deleted when you switch. Hidden pages come back when you switch again.",
    formatsHeading: "Money & dates",
    formatsSubtitle: "Used across bills, balances and reminders.",
    previewHeading: "Preview",
  } as const;
}

/** What Otto says on the first setup step; the mascot's name is filled in by the caller. */
export function setupGreeting(mascotName: string): string {
  return `Hi, I’m ${mascotName}! Set things up your way, and I’ll keep watch over your bills from here on.`;
}

/**
 * The sample bill in the settings preview. Its due date is the 15th of next month, so the
 * day and month never read the same either way round (15/01 vs 01/15).
 */
export const SETUP_PREVIEW_SAMPLE = {
  billName: "Internet bill",
  billAmount: 1899,
  monthLabel: "Due this month",
  monthTotal: 12480.5,
  dueDay: 15,
  reminderHour: 9,
} as const;

export function setupPreviewDates(now = new Date()): { due: Date; reminder: Date } {
  return {
    due: new Date(now.getFullYear(), now.getMonth() + 1, SETUP_PREVIEW_SAMPLE.dueDay),
    reminder: new Date(now.getFullYear(), now.getMonth(), now.getDate(), SETUP_PREVIEW_SAMPLE.reminderHour, 0),
  };
}

export const FIX_OPTIONS = [
  { id: "overspending", label: "Overspending every month" },
  { id: "missing_bills", label: "Missing bill payments" },
  { id: "no_savings", label: "Not saving enough" },
  { id: "losing_track", label: "Losing track of finances" },
] as const;
