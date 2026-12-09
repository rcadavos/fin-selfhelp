import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SetupWizard } from "@/components/onboarding/setup-wizard";
import { hasSavedCurrency } from "@/lib/user-preferences";

export default async function SetupPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // The raw column, not the normalized preferences: those always carry a currency (the
  // default), so only the raw value tells a picked currency from an unpicked one.
  const { data: profile } = await supabase
    .from("profiles")
    .select("user_preferences")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <SetupWizard
      initialName={(user.user_metadata?.full_name as string | undefined) ?? ""}
      userId={user.id}
      currencySaved={hasSavedCurrency(profile?.user_preferences)}
    />
  );
}
