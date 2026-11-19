/* Payment methods catalog — traced 2026-11-12 from
 * DialogsProvider.getPaymentMethodReservationList in dialogs_provider.dart.
 * GET /Medical/GetPaymentMethodDDL → {DDLList: [{ID, Name}]}
 * (payment_method_list_model.dart — same DDLList/ID-all-caps shape as the
 * schedule catalog dropdowns). `paymentMethodId === '1'` means Visa/card
 * (shows a Visa Number field) and `=== '2'` means Cash (shows an Amount
 * Paid + Remaining field), per add_reservation.dart — not something this
 * catalog response itself encodes, just how the real UI branches on it. */
import type { DDL } from "@/lib/services/doctorSchedule";
import { apiGet } from "@/lib/api/client";

export async function getPaymentMethods(): Promise<DDL[]> {
  const res = await apiGet<unknown>("/Medical/GetPaymentMethodDDL");
  const list = (res as unknown as { DDLList?: { ID: string | number; Name: string }[] }).DDLList ?? [];
  return list.map((r) => ({ id: String(r.ID), name: r.Name }));
}
