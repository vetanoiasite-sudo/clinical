/* Patient types catalog — traced 2026-11-12 from
 * DialogsProvider.getPatientTypeList in dialogs_provider.dart.
 * GET /Medical/GetPatientTypeDDl → {DDLList: [{ID, Name}]}
 * (get_patient_type_ddl_model.dart — same DDLList/ID-all-caps shape as the
 * schedule catalog dropdowns). */
import type { DDL } from "@/lib/services/doctorSchedule";
import { apiGet } from "@/lib/api/client";

export async function getPatientTypes(): Promise<DDL[]> {
  const res = await apiGet<unknown>("/Medical/GetPatientTypeDDl");
  const list = (res as unknown as { DDLList?: { ID: string | number; Name: string }[] }).DDLList ?? [];
  return list.map((r) => ({ id: String(r.ID), name: r.Name }));
}
