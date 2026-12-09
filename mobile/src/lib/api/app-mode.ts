import { DEFAULT_APP_MODE, normalizeAppMode, type AppModeId } from "@shared/app-mode";

import { currentUserId, readStoredPreferences, savePreferences } from "@/lib/api/preferences";

// The app mode is `profiles.user_preferences.appMode`, the same value Settings and the
// Bills mode switch write on the web, so switching on one shows on the other.

/** The user's app mode. No profile, an empty `{}` or no `appMode` key all mean "full". */
export async function loadAppMode(): Promise<AppModeId> {
  const preferences = await readStoredPreferences(await currentUserId());
  return preferences ? normalizeAppMode(preferences.appMode) : DEFAULT_APP_MODE;
}

/**
 * Saves the app mode and nothing else. The column holds every web preference (currency,
 * date format, notification switches), so it is read fresh and only `appMode` changes.
 */
export async function saveAppMode(mode: AppModeId): Promise<void> {
  await savePreferences({ appMode: mode });
}
