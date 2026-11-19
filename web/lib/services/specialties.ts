/* Specialties service — docs/API_DOCUMENTATION.md #35,
 * docs/DEEP_DIVE_ADMIN_DIALOGS.md §3 (AddDoctorSpecialityDialog). */
import { apiPost } from "@/lib/api/client";

// Bug fixed here: this file used to also export its own getSpecialties(),
// a second implementation of the exact same GET
// /Medical/GetSpecialityListForDoctorSchedule call already covered by
// getSpecialtiesForSchedule() in lib/services/doctorSchedule.ts — except
// this copy silently dropped NameAr, so any screen that imported THIS one
// instead would have shown specialty names in English only, out of sync
// with every other screen. It had no callers, so it's removed rather than
// fixed — one source of truth (doctorSchedule.ts's getSpecialtiesForSchedule
// + useSpecialtiesForSchedule) for every screen that lists specialties.

/** POST AddEditTeamIndex (`addDoctorTeam`) — a generic cross-module Admin
 *  endpoint, NOT clinical-specific: `DepartmentID: "2"` is hardcoded to mean
 *  "clinical/medical department" within the shared Team concept
 *  (docs/DEEP_DIVE_ADMIN_DIALOGS.md §3). Note the lowercase `active`/
 *  `description` keys — confirmed as-is, inconsistent with the rest of the
 *  API's PascalCase convention. */
export async function addSpecialty(name: string, nameAr: string, description?: string): Promise<string> {
  const res = await apiPost<unknown>("/Admin/AddEditTeamIndex", {
    DepartmentID: "2", Name: name, NameAr: nameAr, active: true, description: description ?? "",
  });
  return String((res as { ID?: string | number }).ID ?? "");
}
