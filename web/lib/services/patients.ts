/* Patients service — docs/API_DOCUMENTATION.md #17 (addClientPatientInfo).
 *
 * GetPatientList/UpdatePatientInfo/deletePatient (below) back the Patients
 * management screen — this project's own addition (no confirmed real-app
 * equivalent list/edit screen), built so a registered patient can actually
 * be looked up and corrected instead of only ever being touched once at
 * creation. */
import { apiGet, apiPost } from "@/lib/api/client";
import type { DDL } from "@/lib/services/doctorSchedule";

export interface AddPatientInput {
  clientName: string; mobile: string; email?: string; identityNumber?: string;
  nationalityId?: string; gender?: "male" | "female"; birthDate?: string; salesPersonId?: string;
}

export interface PatientRecord {
  id: string; clientName: string; clientMobile: string; email: string; identityNumber: string;
  nationalityId: string; nationalityName: string; gender: string; birthDate: string;
}

interface PatientRow {
  Id: string | number; ClientName?: string; ClientMobile?: string; Email?: string; IdentityNumber?: string;
  NationalityId?: string | number; NationalityName?: string; Gender?: string; BirthDate?: string;
}
function toPatient(r: PatientRow): PatientRecord {
  return {
    id: String(r.Id), clientName: r.ClientName ?? "", clientMobile: r.ClientMobile ?? "", email: r.Email ?? "",
    identityNumber: r.IdentityNumber ?? "", nationalityId: String(r.NationalityId ?? ""), nationalityName: r.NationalityName ?? "",
    gender: r.Gender ?? "", birthDate: r.BirthDate ?? "",
  };
}

/** GET GetPatientList. */
export async function getPatientList(searchKey?: string): Promise<PatientRecord[]> {
  const res = await apiGet<{ PatientList?: PatientRow[] }>("/Medical/GetPatientList", { SearchKey: searchKey });
  return (res.Data?.PatientList ?? []).map(toPatient);
}

export interface UpdatePatientInput {
  id: string; clientName: string; mobile: string; email?: string; identityNumber?: string;
  nationalityId?: string; gender?: "male" | "female"; birthDate?: string;
}

/** POST UpdatePatientInfo. */
export async function updatePatient(input: UpdatePatientInput): Promise<void> {
  await apiPost("/Medical/UpdatePatientInfo", {
    Id: input.id, ClientName: input.clientName, Email: input.email, ClientMobile: input.mobile,
    IdentityNumber: input.identityNumber, NationalityId: input.nationalityId,
    Gender: input.gender === "female" ? "F" : input.gender === "male" ? "M" : undefined, BirthDate: input.birthDate,
  });
}

/** POST DeletePatient. */
export async function deletePatient(id: string): Promise<void> {
  await apiPost("/Medical/DeletePatient", undefined, { Id: id });
}

/** POST AddClientPatientInfo. */
export async function addPatient(input: AddPatientInput): Promise<string> {
  const res = await apiPost<unknown>("/Medical/AddClientPatientInfo", {
    ClientName: input.clientName, salesPersonID: input.salesPersonId, Email: input.email,
    ClientMobile: input.mobile, IdentityNumber: input.identityNumber, NationalityId: input.nationalityId,
    Gender: input.gender === "female" ? "F" : input.gender === "male" ? "M" : undefined, BirthDate: input.birthDate,
  });
  return String((res as { ID?: string | number }).ID ?? "");
}

/** The patient search/picker shown mid-booking (`ClientsWidgetDropDownWeb`
 *  with `clientType: 'Individual'`) is actually backed by
 *  `AccountsAndFinanceProvider.fetchClients` — NOT `SalesForceClientsProvider`
 *  as docs/DEEP_DIVE_BUSINESS_LOGIC.md had guessed (traced 2026-11-12) —
 *  → `GET /Client/GetClientList`, headers `SearchKey`/`ClientType`.
 *  Response is `{Result, Errors, DDLList: [{ID, Name}]}` (confirmed from
 *  `clients_model.dart` — same `DDLList`/`ID`-all-caps shape as the
 *  schedule catalog dropdowns). No page in this project calls this yet
 *  (no "Add Reservation" dialog has been built), but the service itself
 *  is now correctly wired, not a stub. */
export async function getPatientOptions(name?: string): Promise<DDL[]> {
  const res = await apiGet<unknown>("/Client/GetClientList", { SearchKey: name, ClientType: "Individual" });
  const list = (res as unknown as { DDLList?: { ID: string | number; Name: string }[] }).DDLList ?? [];
  return list.map((r) => ({ id: String(r.ID), name: r.Name }));
}
