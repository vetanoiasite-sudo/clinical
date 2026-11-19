/* Nationalities catalog — traced 2026-11-12 from
 * DialogsProvider.getNationality in dialogs_provider.dart.
 * GET /api/Country/Nationality → {Result, Errors, Data: [{Id, Nationality1}]}
 * (nationality_model.dart) — note this one is genuinely different from every
 * other catalog dropdown: plain `Data` (not `DDLList`), `Id` lowercase-d, and
 * the name field is `Nationality1`, not `Name`. */
import type { DDL } from "@/lib/services/doctorSchedule";
import { apiGet } from "@/lib/api/client";

export async function getNationalities(): Promise<DDL[]> {
  const res = await apiGet<{ Id: number; Nationality1: string }[]>("/api/Country/Nationality");
  return (res.Data ?? []).map((r) => ({ id: String(r.Id), name: r.Nationality1 }));
}
