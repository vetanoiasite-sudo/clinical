/* Branches catalog — traced 2026-11-12 from DialogsProvider's branch list
 * fetch (dialogs_provider.dart), used by the Add/Edit Doctor Schedule
 * dialog's Branch Name field.
 * GET /HR/Branch/GetBranchesList → {DDLList: [{ID, Name}]} (branch_model.dart
 * — same DDLList/ID-all-caps shape as the schedule catalog dropdowns). This
 * is a generic cross-module HR endpoint, not clinic-specific. */
import type { DDL } from "@/lib/services/doctorSchedule";
import { apiGet } from "@/lib/api/client";

export async function getBranches(): Promise<DDL[]> {
  const res = await apiGet<unknown>("/HR/Branch/GetBranchesList");
  const list = (res as unknown as { DDLList?: { ID: string | number; Name: string; NameAr?: string }[] }).DDLList ?? [];
  return list.map((r) => ({ id: String(r.ID), name: r.Name, nameAr: r.NameAr || undefined }));
}
