/* Reservation Tickets Dashboard service — docs/API_DOCUMENTATION.md "Shared
 * reporting dashboard" (#36-42). This dashboard is NOT clinical-specific
 * backend-side: it's the InternalTicketProvider's SalesOfferDashboardByType
 * widget reused with OfferType="ExtClinics" (see the doc's extraction-risk
 * note) — every call below carries that header pair unconditionally.
 *
 * docs/DEEP_DIVE_ROLES_PERMISSIONS.md §3 confirms this screen has NO
 * "my data vs all data" default scoping (unlike Reports, see reports.ts) —
 * the Creator filter here starts empty (= everyone) for everyone. */
import { apiGet } from "@/lib/api/client";

const OFFER = { OfferType: "ExtClinics", OfferTypeReturn: "ExtClinics Return" };

export interface DashboardHeader { count: number; sum: number }

/** GET GetMedicalDashboard — the Day/Month/Year/Duration header figures. */
export async function getDashboardHeader(params: { year: number; month?: number; day?: number; from?: string; to?: string }): Promise<{
  day?: DashboardHeader; month?: DashboardHeader; year?: DashboardHeader; duration?: DashboardHeader;
}> {
  const res = await apiGet<{ Day?: { Count: number; Sum: number }; Month?: { Count: number; Sum: number }; Year?: { Count: number; Sum: number }; Duration?: { Count: number; Sum: number } }>(
    "/Medical/GetMedicalDashboard",
    { ...OFFER, year: params.year, month: params.month, day: params.day, From: params.from, To: params.to },
  );
  const map = (v?: { Count: number; Sum: number }) => (v ? { count: v.Count, sum: v.Sum } : undefined);
  return { day: map(res.Data?.Day), month: map(res.Data?.Month), year: map(res.Data?.Year), duration: map(res.Data?.Duration) };
}

export interface TopDoctor { name: string; count: number; sum: number; img?: string }

/** GET GetTopDoctors. */
export async function getTopDoctors(params: { year: number; month?: number; day?: number; creatorId?: string; from?: string; to?: string }): Promise<TopDoctor[]> {
  const res = await apiGet<{ Name: string; Count: number; Sum: number; Img?: string }[]>(
    "/Medical/GetTopDoctors",
    { ...OFFER, year: params.year, month: params.month, day: params.day, CreatorId: params.creatorId, From: params.from, To: params.to },
  );
  return (res.Data ?? []).map((d) => ({ name: d.Name, count: d.Count, sum: d.Sum, img: d.Img }));
}

export interface DoctorOfCategory { doctorName: string; doctorId: string; doctorImg?: string; totalSum: number; ticketsCount: number; patientsCount: number }
export interface CategoryBreakdown { name: string; nameAr?: string; count: number; sum: number; groupedById: string; doctors: DoctorOfCategory[] }

/** `MedicalOfferDepartmentList.fromJson` (internal_tickets_by_departments.dart)
 *  — confirmed 2026-11-12: each category row also carries `GroupedById` and
 *  a per-doctor drill-down (`DoctorsOfDepartmentList`), which this had been
 *  dropping entirely — TicketsDashboard.tsx's doctor-breakdown panel was
 *  faking a single "—" row instead of the real per-doctor list. */
async function getBreakdown(path: string, params: { year: number; month?: number; day?: number; creatorId?: string; from?: string; to?: string }): Promise<CategoryBreakdown[]> {
  const res = await apiGet<{ InternalTicketDepartmentList?: {
    Name: string; NameAr?: string; Count: number; Sum: number; GroupedById?: string | number;
    DoctorsOfDepartmentList?: { DoctorName: string; DoctorId: string | number; DoctorImg?: string; TotalSum: number; TicketsCount: number; PatientsCount: number }[];
  }[] }>(
    path, { ...OFFER, year: params.year, month: params.month, day: params.day, CreatorId: params.creatorId, From: params.from, To: params.to },
  );
  return (res.Data?.InternalTicketDepartmentList ?? []).map((d) => ({
    name: d.Name, nameAr: d.NameAr, count: d.Count, sum: d.Sum, groupedById: String(d.GroupedById ?? ""),
    doctors: (d.DoctorsOfDepartmentList ?? []).map((doc) => ({
      doctorName: doc.DoctorName, doctorId: String(doc.DoctorId), doctorImg: doc.DoctorImg,
      totalSum: doc.TotalSum, ticketsCount: doc.TicketsCount, patientsCount: doc.PatientsCount,
    })),
  }));
}

/** GET GetMedicalByCategories — the "Categories" breakdown. */
export const getByCategories = (params: Parameters<typeof getBreakdown>[1]) => getBreakdown("/Medical/GetMedicalByCategories", params);
/** GET GetMedicalByTeams — UI label "Doctor's Specialty". */
export const getBySpecialty = (params: Parameters<typeof getBreakdown>[1]) => getBreakdown("/Medical/GetMedicalByTeams", params);
/** GET GetMedicalByItemCategories — UI label "Diagnosis". */
export const getByDiagnosis = (params: Parameters<typeof getBreakdown>[1]) => getBreakdown("/Medical/GetMedicalByItemCategories", params);

export interface DoctorEarnings {
  doctorId: string; doctorName: string; doctorNameAr?: string; specialtyName?: string; specialtyNameAr?: string;
  monthCount: number; monthSum: number; yearCount: number; yearSum: number;
  rangeCount: number; rangeSum: number;
}

/** GET GetDoctorEarnings — each doctor's ticket count/revenue for the given
 *  month and for the whole year, side by side (the Doctor Earnings report).
 *  `specialtyId` narrows the doctor list to one specialty; `from`/`to`
 *  adds a third, custom-range figure on top of month/year. */
export async function getDoctorEarnings(params: { year: number; month: number; specialtyId?: string; from?: string; to?: string }): Promise<DoctorEarnings[]> {
  const res = await apiGet<{
    DoctorId: string; DoctorName: string; DoctorNameAr?: string; SpecialityName?: string; SpecialityNameAr?: string;
    MonthCount: number; MonthSum: number; YearCount: number; YearSum: number; RangeCount: number; RangeSum: number;
  }[]>("/Medical/GetDoctorEarnings", {
    ...OFFER, year: params.year, month: params.month, SpecialityId: params.specialtyId, From: params.from, To: params.to,
  });
  return (res.Data ?? []).map((d) => ({
    doctorId: d.DoctorId, doctorName: d.DoctorName, doctorNameAr: d.DoctorNameAr || undefined,
    specialtyName: d.SpecialityName || undefined, specialtyNameAr: d.SpecialityNameAr || undefined,
    monthCount: d.MonthCount, monthSum: d.MonthSum, yearCount: d.YearCount, yearSum: d.YearSum,
    rangeCount: d.RangeCount, rangeSum: d.RangeSum,
  }));
}

/** GET GetSalesOfferForStoreExcel — returns a server-generated file URL to
 *  open in a new tab. Confirmed 2026-11-12 against `ExcelModel.fromJson`
 *  (excel_model.dart): `{Result, Errors, Data: <string>}` — a plain URL,
 *  no longer a guess. */
export async function getTicketsExcelUrl(params: { from: string; to: string; userId?: string }): Promise<string | null> {
  const res = await apiGet<unknown>("/Medical/GetSalesOfferForStoreExcel", { ...OFFER, from: params.from, to: params.to, UserId: params.userId });
  return typeof res.Data === "string" ? res.Data : null;
}

/** GET GetSalesOfferForStoreForAllUsersPDF. */
export async function getTicketsPdfUrl(params: { fromDate: string; toDate: string; userId?: string }): Promise<string | null> {
  const res = await apiGet<unknown>("/Medical/GetSalesOfferForStoreForAllUsersPDF", { ...OFFER, FromDate: params.fromDate, ToDate: params.toDate, UserId: params.userId });
  return typeof res.Data === "string" ? res.Data : null;
}
