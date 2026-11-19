/* Doctors service — docs/API_DOCUMENTATION.md #14,
 * docs/DEEP_DIVE_ADMIN_DIALOGS.md §1 (AddDoctorDialog). */
import { apiForm, apiGet } from "@/lib/api/client";

export interface AddDoctorInput {
  firstName: string; lastName: string; firstNameAr: string; lastNameAr: string;
  middleName?: string; middleNameAr?: string; mobile: string; email?: string; password?: string; photo?: File;
  specialityId?: string; percentageTypeId?: string;
}

export interface DoctorOption {
  id: string; name: string; nameAr?: string;
  specialityId?: string; specialityName?: string; percentageTypeId?: string; percentageTypeName?: string;
}

/** POST CreateDoctorUser (multipart — the only multipart endpoint in this
 *  module, for the photo field). Email/password auto-generate server-side
 *  when left blank per the old dialog's behaviour (docs/DEEP_DIVE_ADMIN_DIALOGS.md §1);
 *  this client simply omits them when blank rather than replicating the old
 *  app's placeholder-string generation, which is itself not a business rule
 *  worth porting. Unlike the old dialog, EN and AR middle names are each sent
 *  from their own field — the old app's confirmed bug (both sent from the AR
 *  controller) is NOT replicated here. */
export async function addDoctorUser(input: AddDoctorInput): Promise<string> {
  const res = await apiForm<unknown>("/Medical/CreateDoctorUser", {
    FirstName: input.firstName, ARFirstName: input.firstNameAr,
    MiddleName: input.middleName, ARMiddleName: input.middleNameAr,
    LastName: input.lastName, ARLastName: input.lastNameAr,
    Email: input.email, Mobile: input.mobile, Password: input.password, Photo: input.photo,
    SpecialityId: input.specialityId, PercentageTypeId: input.percentageTypeId,
  });
  return String((res as { ID?: string | number }).ID ?? "");
}

/** The real app's doctor picker (`WorkerNameDialog`) is backed by
 *  `DialogsProvider.fetchHrUsersList` → `GET /HrUser/GetHrUserListDDl`
 *  (traced 2026-11-12, previously flagged as not-traced): headers
 *  `DoctorSpecialtyId`/`SearchKey`/`CurrentPage`/`NumberOfItemsPerPage`,
 *  response `Data.HrUserLists: [{Id, Name, ImgPath}]` (confirmed from
 *  `hr_user_list_model.dart` — `Id` capital-I-lowercase-d here, NOT the
 *  `ID` all-caps most other write-responses use). No page in this project
 *  calls this yet (no "Add Reservation" dialog has been built), but the
 *  service itself is now correctly wired, not a stub. */
export async function getDoctorOptions(specialtyId?: string, searchKey?: string): Promise<DoctorOption[]> {
  const res = await apiGet<{
    HrUserLists?: {
      Id: string | number; Name: string; NameAr?: string; ImgPath?: string;
      SpecialityId?: string; SpecialityName?: string; PercentageTypeId?: string; PercentageTypeName?: string;
    }[];
  }>("/HrUser/GetHrUserListDDl", {
    DoctorSpecialtyId: specialtyId, SearchKey: searchKey, CurrentPage: 1, NumberOfItemsPerPage: 20,
  });
  return (res.Data?.HrUserLists ?? []).map((r) => ({
    id: String(r.Id), name: r.Name, nameAr: r.NameAr || undefined,
    specialityId: r.SpecialityId || undefined, specialityName: r.SpecialityName || undefined,
    percentageTypeId: r.PercentageTypeId || undefined, percentageTypeName: r.PercentageTypeName || undefined,
  }));
}
