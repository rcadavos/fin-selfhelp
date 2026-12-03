import { BillForm } from "@/components/bills/bill-form";
import { Screen } from "@/components/app/screen";

export default function NewBillScreen() {
  return (
    <Screen title="Add a bill" subtitle="It shows on Bills in the months it is due." back>
      <BillForm />
    </Screen>
  );
}
