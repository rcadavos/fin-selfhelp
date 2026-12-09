import { type AppModeId, DEFAULT_APP_MODE, normalizeAppMode } from "@/lib/constants/app-mode";
import {
  formatCurrencyWithPreferences,
  formatNumberWithPreferences,
  type NumberGroupingId,
} from "@/lib/shared/number-format";
import {
  type DateFormatId,
  type DisplayPreferences,
  type LanguageId,
  type TimeFormatId,
  DEFAULT_DISPLAY_PREFERENCES,
  formatDateWithPreferences,
  formatTimeWithPreferences,
  normalizeDisplayPreferences,
} from "@/lib/shared/preferences";

/**
 * Preferences: primary store is `profiles.user_preferences` (JSON) when logged in;
 * localStorage mirrors for offline / logged-out formatting.
 *
 * The display half (dates, times, money, numbers) and its option lists live in
 * `src/lib/shared/preferences.ts`, which the mobile app reads too.
 */

export const USER_PREFERENCES_STORAGE_KEY = "omnitrak-user-preferences-v1";

export type { DateFormatId, LanguageId, NumberGroupingId, TimeFormatId };

export type UserPreferences = DisplayPreferences & {
  /** Which slice of the app is switched on (see `src/lib/shared/app-mode.ts`). */
  appMode: AppModeId;
  notificationsEnabled: boolean;
  billRemindersEnabled: boolean;
  subscriptionAlertsEnabled: boolean;
};

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  appMode: DEFAULT_APP_MODE,
  ...DEFAULT_DISPLAY_PREFERENCES,
  notificationsEnabled: true,
  billRemindersEnabled: true,
  subscriptionAlertsEnabled: true,
};

/** Merge DB or localStorage JSON with defaults; drop invalid keys. */
export function normalizeUserPreferences(raw: unknown): UserPreferences {
  const base: UserPreferences = { ...DEFAULT_USER_PREFERENCES, ...normalizeDisplayPreferences(raw) };
  if (!raw || typeof raw !== "object") return base;
  const o = raw as Record<string, unknown>;

  if (o.appMode !== undefined) base.appMode = normalizeAppMode(o.appMode);
  if (typeof o.notificationsEnabled === "boolean") base.notificationsEnabled = o.notificationsEnabled;
  if (typeof o.billRemindersEnabled === "boolean") base.billRemindersEnabled = o.billRemindersEnabled;
  if (typeof o.subscriptionAlertsEnabled === "boolean") base.subscriptionAlertsEnabled = o.subscriptionAlertsEnabled;

  return base;
}

/**
 * App mode straight off a raw `profiles.user_preferences` JSON value. Server-safe:
 * `useAppMode()` is a client hook, so server actions and cron routes read the column
 * themselves and normalize it here.
 *
 * NULL, `{}` (the column default) and a missing `appMode` key all yield the default
 * "full" mode, so existing accounts keep todays behaviour. Do not reach for
 * `normalizeAppMode()` with the whole column — it expects the mode string alone and
 * would silently answer "full" for everyone.
 */
export function appModeFromPreferencesJson(raw: unknown): AppModeId {
  return normalizeUserPreferences(raw).appMode;
}

let clientPreferenceCache: UserPreferences = { ...DEFAULT_USER_PREFERENCES };

export function setClientPreferenceCache(prefs: UserPreferences): void {
  clientPreferenceCache = { ...prefs };
}

export function getClientPreferenceCache(): UserPreferences {
  return clientPreferenceCache;
}

export function loadUserPreferences(): UserPreferences {
  if (typeof window === "undefined") return { ...DEFAULT_USER_PREFERENCES };
  try {
    const raw = localStorage.getItem(USER_PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_PREFERENCES };
    const parsed = JSON.parse(raw) as unknown;
    return normalizeUserPreferences(parsed);
  } catch {
    return { ...DEFAULT_USER_PREFERENCES };
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(USER_PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
  setClientPreferenceCache(prefs);
}

export { formatCurrencyWithPreferences, formatDateWithPreferences, formatNumberWithPreferences, formatTimeWithPreferences };

export {
  CURRENCY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  LANGUAGE_OPTIONS,
  NUMBER_GROUPING_OPTIONS,
  TIME_FORMAT_OPTIONS,
  hasSavedCurrency,
} from "@/lib/shared/preferences";
