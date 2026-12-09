import { normalizeAppMode } from "@shared/app-mode";
import type { SetupSettings } from "@shared/onboarding";
import { hasSavedCurrency, normalizeDisplayPreferences } from "@shared/preferences";

import { supabase } from "@/lib/supabase";

// `profiles.user_preferences` is one JSON column holding every web preference: the app
// mode, how dates and money look, and the notification switches. The app writes only the
// keys it changes, on top of a fresh read, so it never drops one it does not know about.

export async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) throw new Error("Not logged in.");
  return userId;
}

/** The raw column. No profile row and a non-object value both read as `null`. */
export async function readStoredPreferences(userId: string): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("user_preferences")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const raw = data?.user_preferences;
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
}

/** Writes `patch` over the stored preferences, keeping every other key as it is. */
export async function savePreferences(patch: Record<string, unknown>): Promise<void> {
  const userId = await currentUserId();
  const preferences = await readStoredPreferences(userId);

  const { data, error } = await supabase
    .from("profiles")
    .update({ user_preferences: { ...preferences, ...patch } })
    .eq("user_id", userId)
    .select("id");
  if (error) throw new Error(error.message);
  // RLS turns an update it refuses into zero rows, not an error.
  if (!data || data.length === 0) throw new Error("Your profile could not be updated. Try again.");
}

export type StoredSetupSettings = {
  settings: SetupSettings;
  /** False when no currency is stored yet, so the setup screen may guess one from the phone's region. */
  currencySaved: boolean;
};

/** What the setup screen starts from: the stored mode and display preferences, defaults filled in. */
export async function loadSetupSettings(): Promise<StoredSetupSettings> {
  const raw = await readStoredPreferences(await currentUserId());
  return {
    settings: { appMode: normalizeAppMode(raw?.appMode), ...normalizeDisplayPreferences(raw) },
    currencySaved: hasSavedCurrency(raw),
  };
}
