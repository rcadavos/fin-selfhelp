import { DEFAULT_APP_MODE, normalizeAppMode, type AppModeId } from "@shared/app-mode";

import { supabase } from "@/lib/supabase";

// The app mode is `profiles.user_preferences.appMode`, the same value Settings and the
// Bills mode switch write on the web, so switching on one shows on the other.

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) throw new Error("Not logged in.");
  return userId;
}

async function readPreferences(userId: string): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("user_preferences")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const raw = data?.user_preferences;
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
}

/** The user's app mode. No profile, an empty `{}` or no `appMode` key all mean "full". */
export async function loadAppMode(): Promise<AppModeId> {
  const preferences = await readPreferences(await currentUserId());
  return preferences ? normalizeAppMode(preferences.appMode) : DEFAULT_APP_MODE;
}

/**
 * Saves the app mode and nothing else. The column holds every web preference (currency,
 * date format, notification switches), so it is read fresh and only `appMode` changes.
 */
export async function saveAppMode(mode: AppModeId): Promise<void> {
  const userId = await currentUserId();
  const preferences = await readPreferences(userId);

  const { data, error } = await supabase
    .from("profiles")
    .update({ user_preferences: { ...preferences, appMode: mode } })
    .eq("user_id", userId)
    .select("id");
  if (error) throw new Error(error.message);
  // RLS turns an update it refuses into zero rows, not an error.
  if (!data || data.length === 0) throw new Error("Your profile could not be updated. Try again.");
}
