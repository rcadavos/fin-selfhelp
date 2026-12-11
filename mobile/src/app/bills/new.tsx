import { useLocalSearchParams } from "expo-router";

import { BillForm } from "@/components/bills/bill-form";
import { Screen } from "@/components/app/screen";
import { monthFromParam } from "@/lib/utils/month";

export default function NewBillScreen() {
  // The month Bills was showing: an actual amount typed here belongs to it.
  const { month } = useLocalSearchParams<{ month?: string }>();

  return (
    <Screen title="Add a bill" subtitle="It shows on Bills in the months it is due." back>
      <BillForm month={monthFromParam(month)} />
    </Screen>
  );
}
