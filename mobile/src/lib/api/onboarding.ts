import { ONBOARDING_COMPLETE_KEY } from "@shared/onboarding";

import { supabase } from "@/lib/supabase";

/**
 * Marks setup as done, the app's counterpart of the web's `completeOnboarding` action:
 * the same `user_metadata` keys, so a phone signup is not sent through `/setup` again on
 * the web. Goals are left out: the app has no Goals page to show them on.
 *
 * The metadata change reaches `UserProvider` through `onAuthStateChange`, and the root
 * stack then swaps the setup screen for the tabs.
 */
export async function completeOnboarding({ fullName, fixes }: { fullName?: string; fixes?: string[] } = {}) {
  const data: Record<string, unknown> = { [ONBOARDING_COMPLETE_KEY]: true };
  if (fullName?.trim()) data.full_name = fullName.trim();
  if (fixes?.length) data.onboarding_fixes = fixes;

  const { error } = await supabase.auth.updateUser({ data });
  if (error) throw new Error(error.message);
}
