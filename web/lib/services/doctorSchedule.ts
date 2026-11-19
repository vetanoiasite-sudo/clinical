/* Doctor schedule service — docs/API_DOCUMENTATION.md "Doctor schedule" (#1-11)
 * and docs/DEEP_DIVE_ADMIN_DIALOGS.md §2. Two genuinely different grids share
 * this backend: by-ROOM (admin setup) and by-DOCTOR (day-to-day booking) —
 * see README.md's 2026-11-11 correction.
 *
 * 2026-11-12: every READ response shape below was re-verified line-by-line
 * against the real Dart models (doctor_schedule_by_room_model.dart,
 * get_doctor_schedule_by_doctor_model.dart, doctor_schedule_by_week_model.dart,
 * doctor_schedule_ddl_model.dart) rather than re-deriving it from
 * API_DOCUMENTATION.md's prose — the WRITE bodies there were already
 * confirmed correct, but nobody had checked the READ field casing this
 * closely before, and it turned out to be a mess: the by-room and by-doctor
 * endpoints use genuinely different casing for the same concepts
 * (DoctorId vs DoctorID, SpecialityId vs SpecialityID, lowercase
 * consultationPrice vs ConsultationPrice, DoctorStatusId vs StatusID, …) —
 * each mapper below is kept separate on purpose, not shared, because
 * assuming they match is exactly what caused this. */
import type { DoctorSchedule, PercentageType, ScheduleStatus } from "@/lib/types";
import { apiGet, apiPost } from "@/lib/api/client";
import type { PaginationHeader } from "@/lib/api/client";

export interface DDL { id: string; name: string; nameAr?: string }

/** Every DDL dropdown (percentage types, schedule statuses, specialties,
 *  week days) shares `DoctorScheduleDDLModel`, whose list sits under
 *  `DDLList` (not `Data`) with each item's id under `ID` (not `Id`).
 *  `NameAr` is additive on top of that shape — present for the catalog
 *  dropdowns that have a stored Arabic name, absent otherwise. */
function toDDL(ddlList: { ID?: string | number; Name?: string; NameAr?: string }[] | undefined): DDL[] {
  return (ddlList ?? []).map((r) => ({ id: String(r.ID ?? ""), name: r.Name ?? "", nameAr: r.NameAr || undefined }));
}

/** Picks whichever name matches the CURRENT UI language — not both at once.
 *  Falls back to the other one only if the preferred language's name is
 *  missing (e.g. an older record with no stored Arabic name). This is the
 *  dropdown-display counterpart to the UI's own locale switch: the catalog
 *  data (specialties, week days, statuses, doctor names, …) should read in
 *  the same language as everything else on screen. */
export function localized(item: { name: string; nameAr?: string }, locale: string): string {
  if (locale === "ar") return item.nameAr || item.name;
  return item.name || item.nameAr || "";
}

const STATUS_BY_NAME: Record<string, ScheduleStatus> = {
  active: "active", "on leave": "on_leave", inactive: "inactive",
};
function toStatus(name: string | undefined): ScheduleStatus {
  return STATUS_BY_NAME[(name ?? "").trim().toLowerCase()] ?? "active";
}
const PCT_BY_NAME: Record<string, PercentageType> = { fixed: "fixed", percentage: "percentage" };
function toPercentageType(name: string | undefined): PercentageType | undefined {
  return name ? PCT_BY_NAME[name.trim().toLowerCase()] : undefined;
}

/* ---- by-ROOM (GetRoomsWithSchedule / doctor_schedule_by_room_model.dart) ---- */

/** `RoomData.fromJson` — note: no RoomId/RoomName duplicated per schedule,
 *  only here on the parent. */
interface RawRoom { Id: string | number; Name: string; Schedules?: RawRoomSchedule[] }

/** `ScheduleByRoom.fromJson` exactly: DoctorId (not DoctorID), SpecialityId
 *  (not SpecialityID), lowercase consultationPrice, Weekday*** (one word),
 *  DoctorStatusId/Name (not StatusID/StatusName), PercentageTypeId (not
 *  …TypeID), and NO RoomId/RoomName/BranchID/BranchName at all here. */
interface RawRoomSchedule {
  Id: string | number; DoctorId?: string | number; DoctorName?: string;
  SpecialityId?: string | number; SpecialityName?: string; SpecialityNameAr?: string;
  Capacity?: string | number; ExaminationPrice?: string | number; consultationPrice?: string | number;
  IntervalFrom?: string; IntervalTo?: string; StartDate?: string; EndDate?: string;
  WeekdayId?: string | number; WeekdayName?: string;
  PercentageTypeId?: string | number; PercentageTypeName?: string;
  DoctorStatusId?: string | number; DoctorStatusName?: string;
  HoldQuantity?: string | number;
}

function toRoomSchedule(r: RawRoomSchedule, roomId: string, roomName: string): DoctorSchedule {
  return {
    id: String(r.Id), doctorId: String(r.DoctorId ?? ""), doctorName: r.DoctorName ?? "",
    specialtyId: String(r.SpecialityId ?? ""), specialtyName: r.SpecialityName ?? "", specialtyNameAr: r.SpecialityNameAr || undefined,
    statusId: String(r.DoctorStatusId ?? ""), status: toStatus(r.DoctorStatusName),
    roomId, roomName,
    weekDayId: String(r.WeekdayId ?? ""), weekDayName: r.WeekdayName,
    holdQuantity: Number(r.HoldQuantity ?? 0),
    capacity: Number(r.Capacity ?? 0), examinationPrice: Number(r.ExaminationPrice ?? 0),
    consultationPrice: Number(r.consultationPrice ?? 0),
    percentageTypeId: r.PercentageTypeId != null ? String(r.PercentageTypeId) : undefined,
    percentageType: toPercentageType(r.PercentageTypeName),
    intervalFrom: r.IntervalFrom ?? "00:00:00", intervalTo: r.IntervalTo ?? "23:59:00",
    startDate: r.StartDate ?? "", endDate: r.EndDate ?? "",
  };
}

export interface RoomGroup { roomId: string; roomName: string; schedules: DoctorSchedule[] }

/** GET getDoctorScheduleByRoomHandler — the admin by-room grid. */
export async function getDoctorScheduleByRoom(params: {
  day: string; currentPage: number; numberOfItemsPerPage: number; searchKey?: string;
}): Promise<{ rooms: RoomGroup[]; pagination?: PaginationHeader }> {
  const res = await apiGet<{ Rooms?: RawRoom[] }>(
    "/Medical/DoctorRoom/GetRoomsWithSchedule",
    { Day: params.day, CurrentPage: params.currentPage, NumberOfItemsPerPage: params.numberOfItemsPerPage, SearchKey: params.searchKey },
  );
  const rooms = (res.Data?.Rooms ?? []).map((r) => {
    const roomId = String(r.Id), roomName = r.Name;
    return { roomId, roomName, schedules: (r.Schedules ?? []).map((s) => toRoomSchedule(s, roomId, roomName)) };
  });
  return { rooms, pagination: res.PaginationHeader };
}

/* ---- by-DOCTOR (GetDoctorScheduleListGroupedByDoctorName /
   get_doctor_schedule_by_doctor_model.dart) ---- */

/** `DoctorSchedule.fromJson` (the Dart class, not ours) exactly: `ID` (all
 *  caps, unlike by-room's `Id`), `DoctorID` (all caps), `ConsultationPrice`
 *  (capitalised, unlike by-room's lowercase), `StatusID`/`StatusName` AND
 *  separately `DoctorStatusId`/`DoctorStatusName` (two distinct fields —
 *  `status` below reads `DoctorStatusName`, matching what the by-room
 *  mapper treats as THE status, for consistency across both grids),
 *  `RoomId`/`RoomName` (Id lowercase d — yes, inconsistent with `DoctorID`
 *  in the very same model), `SpecialityID` (all caps, unlike by-room's
 *  `SpecialityId`), `WeekDayID`/`WeekDayName` (all caps + two words, unlike
 *  by-room's one-word `Weekday*`). */
interface RawDoctorSchedule {
  ID: string | number; DoctorID?: string | number; DoctorName?: string;
  SpecialityID?: string | number; SpecialityName?: string; SpecialityNameAr?: string;
  StatusID?: string | number; StatusName?: string;
  DoctorStatusId?: string | number; DoctorStatusName?: string;
  RoomId?: string | number; RoomName?: string;
  WeekDayID?: string | number; WeekDayName?: string;
  HoldQuantity?: string | number;
  Capacity?: string | number; ExaminationPrice?: string | number; ConsultationPrice?: string | number;
  PercentageTypeID?: string | number; PercentageTypeName?: string;
  IntervalFrom?: string; IntervalTo?: string; StartDate?: string; EndDate?: string;
}

function toDoctorSchedule(r: RawDoctorSchedule, doctorId: string, doctorName: string): DoctorSchedule {
  return {
    id: String(r.ID), doctorId: doctorId || String(r.DoctorID ?? ""), doctorName: doctorName || (r.DoctorName ?? ""),
    specialtyId: String(r.SpecialityID ?? ""), specialtyName: r.SpecialityName ?? "", specialtyNameAr: r.SpecialityNameAr || undefined,
    statusId: String(r.StatusID ?? r.DoctorStatusId ?? ""), status: toStatus(r.DoctorStatusName ?? r.StatusName),
    roomId: String(r.RoomId ?? ""), roomName: r.RoomName ?? "",
    weekDayId: String(r.WeekDayID ?? ""), weekDayName: r.WeekDayName,
    holdQuantity: Number(r.HoldQuantity ?? 0),
    capacity: Number(r.Capacity ?? 0), examinationPrice: Number(r.ExaminationPrice ?? 0),
    consultationPrice: Number(r.ConsultationPrice ?? 0),
    percentageTypeId: r.PercentageTypeID != null ? String(r.PercentageTypeID) : undefined,
    percentageType: toPercentageType(r.PercentageTypeName),
    intervalFrom: r.IntervalFrom ?? "00:00:00", intervalTo: r.IntervalTo ?? "23:59:00",
    startDate: r.StartDate ?? "", endDate: r.EndDate ?? "",
  };
}

export interface DoctorGroup { doctorId: string; doctorName: string; schedules: DoctorSchedule[] }

/** GET getDoctorScheduleByDoctorName. Real response has NO doctor-level id
 *  at all (`Doctor.fromJson` only carries `DoctorName` + the list) — the id
 *  is recovered from the first schedule's own `DoctorID`. */
export async function getDoctorScheduleByDoctor(params: {
  day: string; specialtyId?: string; searchKey?: string;
}): Promise<DoctorGroup[]> {
  const res = await apiGet<{ DoctorList?: { DoctorName: string; DoctorScheduleList?: RawDoctorSchedule[] }[] }>(
    "/Medical/GetDoctorScheduleListGroupedByDoctorName",
    { DayDate: params.day, SpecialtyID: params.specialtyId, SearchKey: params.searchKey ? encodeURIComponent(params.searchKey) : undefined },
  );
  return (res.Data?.DoctorList ?? []).map((d) => {
    const doctorId = String(d.DoctorScheduleList?.[0]?.DoctorID ?? "");
    return { doctorId, doctorName: d.DoctorName, schedules: (d.DoctorScheduleList ?? []).map((s) => toDoctorSchedule(s, doctorId, d.DoctorName)) };
  });
}

/* ---- weekly (GetDoctorSchedulePerWeek / doctor_schedule_by_week_model.dart) ---- */

/** `ScheduleDays.fromJson` — lighter than a full DoctorSchedule: just the
 *  slot's own dates/times, no doctor/specialty (that's on the parent row). */
interface RawWeekSlot {
  ID: string | number; DateFrom?: string; DateTo?: string; IntervalFrom?: string; IntervalTo?: string;
  Capacity?: string | number; WeekDayID?: string | number; DayName?: string; BranchID?: string | number; BranchName?: string;
}

export interface WeekDaySlot { id: string; intervalFrom: string; intervalTo: string }
export interface WeekRow { doctorName: string; specialtyName: string; specialtyNameAr?: string; days: { date: string; slots: WeekDaySlot[] }[] }

/** GET getScheduleTableByWeek. Sends DateFrom AND DateTo as distinct
 *  headers — the old Flutter client wrote both to the same `DateTo` key (a
 *  confirmed bug, docs/API_DOCUMENTATION.md #1), which this new client does
 *  not replicate. */
export async function getScheduleTableByWeek(params: {
  dateFrom?: string; dateTo?: string; specialtyId?: string; doctorId?: string; branchId?: string;
}): Promise<WeekRow[]> {
  const res = await apiGet<{ DoctorName: string; DoctorSpecialityID?: string; DoctorSpecialityName?: string; DoctorSpecialityNameAr?: string; schedulaDaysList?: { DayDate: string; ScheduleList?: RawWeekSlot[] }[] }[]>(
    "/Medical/GetDoctorSchedulePerWeek",
    { DateFrom: params.dateFrom, DateTo: params.dateTo, SpecialtyID: params.specialtyId, DoctorID: params.doctorId, BranchID: params.branchId },
  );
  return (res.Data ?? []).map((d) => ({
    doctorName: d.DoctorName, specialtyName: d.DoctorSpecialityName ?? "", specialtyNameAr: d.DoctorSpecialityNameAr || undefined,
    days: (d.schedulaDaysList ?? []).map((day) => ({
      date: day.DayDate,
      slots: (day.ScheduleList ?? []).map((s) => ({ id: String(s.ID), intervalFrom: s.IntervalFrom ?? "", intervalTo: s.IntervalTo ?? "" })),
    })),
  }));
}

/** `DoctorScheduleDTO.fromJson` (doctor_schedule_model.dart) — re-verified
 *  2026-11-12 for the Move Reservations dialog's target-schedule picker
 *  (previously unconfirmed, since no page consumed it yet). A THIRD,
 *  genuinely different shape from both grids above: the list sits nested
 *  under `Data.DoctorScheduleDTO` (not `Data` directly), there is only
 *  ONE status pair (`StatusID`/`StatusName`, not separately `DoctorStatusId`
 *  like the by-doctor grid), and — importantly — there is NO room name
 *  field at all, only `RoomId`. The real app itself displays this id in
 *  the room-name slot of its schedule card (`move_reservation_from_schedule
 *  .dart`'s `room: ...doctorScheduleDTO[index].roomId`) — not a bug to fix
 *  here, just what the real screen does too. */
interface RawFlatSchedule {
  ID: string | number; DoctorID?: string | number; DoctorName?: string; Capacity?: string | number;
  IntervalFrom?: string; IntervalTo?: string; ConsultationPrice?: string | number; StatusID?: string | number;
  StatusName?: string; StartDate?: string; EndDate?: string; RoomId?: string | number;
  PercentageTypeID?: string | number; PercentageTypeName?: string; ExaminationPrice?: string | number;
  SpecialityID?: string | number; SpecialityName?: string; SpecialityNameAr?: string; WeekDayID?: string | number; WeekDayName?: string;
  HoldQuantity?: string | number;
}
function toFlatSchedule(r: RawFlatSchedule): DoctorSchedule {
  return {
    id: String(r.ID), doctorId: String(r.DoctorID ?? ""), doctorName: r.DoctorName ?? "",
    specialtyId: String(r.SpecialityID ?? ""), specialtyName: r.SpecialityName ?? "", specialtyNameAr: r.SpecialityNameAr || undefined,
    statusId: String(r.StatusID ?? ""), status: toStatus(r.StatusName),
    roomId: String(r.RoomId ?? ""), roomName: String(r.RoomId ?? ""),
    weekDayId: String(r.WeekDayID ?? ""), weekDayName: r.WeekDayName,
    holdQuantity: Number(r.HoldQuantity ?? 0),
    capacity: Number(r.Capacity ?? 0), examinationPrice: Number(r.ExaminationPrice ?? 0),
    consultationPrice: Number(r.ConsultationPrice ?? 0),
    percentageTypeId: r.PercentageTypeID != null ? String(r.PercentageTypeID) : undefined,
    percentageType: toPercentageType(r.PercentageTypeName),
    intervalFrom: r.IntervalFrom ?? "00:00:00", intervalTo: r.IntervalTo ?? "23:59:00",
    startDate: r.StartDate ?? "", endDate: r.EndDate ?? "",
  };
}

/** GET getDoctorScheduleHandler — flat list, used by the Move Reservations
 *  dialog's "pick a target schedule for the new doctor on this date" step. */
export async function getDoctorScheduleFlat(params: { dayDate?: string; specialtyId?: string; doctorId?: string }): Promise<DoctorSchedule[]> {
  const res = await apiGet<{ DoctorScheduleDTO?: RawFlatSchedule[] }>("/Medical/GetDoctorScheduleList", {
    DayDate: params.dayDate, SpecialtyID: params.specialtyId, DoctorID: params.doctorId,
  });
  return (res.Data?.DoctorScheduleDTO ?? []).map(toFlatSchedule);
}

/** GET GetPercentageTypeListForDoctorSchedule. Confirmed backend-only concept
 *  (docs/DEEP_DIVE_BUSINESS_LOGIC.md #3) — no client-side arithmetic on it. */
export async function getPercentageTypes(): Promise<DDL[]> {
  const res = await apiGet<unknown>("/Medical/GetPercentageTypeListForDoctorSchedule");
  return toDDL((res as unknown as { DDLList?: { ID?: string | number; Name?: string }[] }).DDLList);
}

export async function getScheduleStatuses(): Promise<DDL[]> {
  const res = await apiGet<unknown>("/Medical/GetDoctorSchedulestatus");
  return toDDL((res as unknown as { DDLList?: { ID?: string | number; Name?: string }[] }).DDLList);
}

export async function getSpecialtiesForSchedule(doctorId?: string): Promise<DDL[]> {
  const res = await apiGet<unknown>("/Medical/GetSpecialityListForDoctorSchedule", { DoctorID: doctorId });
  return toDDL((res as unknown as { DDLList?: { ID?: string | number; Name?: string }[] }).DDLList);
}

export async function getWeekDays(): Promise<DDL[]> {
  const res = await apiGet<unknown>("/Medical/GetWeekDaysListForDoctorSchedule");
  return toDDL((res as unknown as { DDLList?: { ID?: string | number; Name?: string }[] }).DDLList);
}

/** GET GetDoctorRoomList (`getAllRoomsListForDoctorSchedule` /
 *  doctor_schedule_all_room_list_model.dart) — the room list sits under
 *  `Data.DoctorRoomsList`, not `Data` directly; items are `{Id, Name,
 *  Active}` (confirmed correct casing already). */
export async function getAllRoomsForSchedule(params: { searchKey?: string; currentPage: number; numberOfItemsPerPage: number; branchId?: string }): Promise<DDL[]> {
  const res = await apiGet<{ DoctorRoomsList?: { Id: string | number; Name: string }[] }>("/Medical/DoctorRoom/GetDoctorRoomList", {
    SearchKey: params.searchKey, CurrentPage: params.currentPage, NumberOfItemsPerPage: params.numberOfItemsPerPage, BranchID: params.branchId,
  });
  return (res.Data?.DoctorRoomsList ?? []).map((r) => ({ id: String(r.Id), name: r.Name }));
}

export interface AddScheduleInput {
  doctorId: string; capacity: number; intervalFrom: string; intervalTo: string; consultationPrice: number;
  statusId?: string; startDate: string; endDate: string; roomId: string; percentageTypeId?: string;
  examinationPrice: number; weekDayId?: string; specialtyId?: string; holdQuantity?: number; branchId?: string;
}

/** POST AddDoctorSchedule. Write body re-confirmed verbatim against
 *  clinical_provider.dart's `addDoctorSchedule` — matches exactly,
 *  including the specialty riding under `TeamID` (docs/API_DOCUMENTATION.md
 *  #10 — specialty and "team" are the same backend concept). */
export async function addDoctorSchedule(input: AddScheduleInput): Promise<string> {
  const res = await apiPost<unknown>("/Medical/AddDoctorSchedule", {
    DoctorID: input.doctorId, Capacity: input.capacity, IntervalFrom: input.intervalFrom, IntervalTo: input.intervalTo,
    ConsultationPrice: input.consultationPrice, StatusID: input.statusId, StartDate: input.startDate, EndDate: input.endDate,
    RoomId: input.roomId, PercentageTypeID: input.percentageTypeId, ExaminationPrice: input.examinationPrice,
    WeekDayID: input.weekDayId, TeamID: input.specialtyId, HoldQuantity: input.holdQuantity, BranchID: input.branchId,
  });
  return String((res as { ID?: string | number }).ID ?? "");
}

export interface EditScheduleInput {
  id: string; capacity: number; intervalFrom: string; intervalTo: string; consultationPrice: number;
  statusId: string; endDate?: string; roomId: string; percentageTypeId?: string; examinationPrice: number;
  weekDayId?: string; holdQuantity?: number;
}

/** POST EditDoctorSchedule. DoctorID/StartDate/specialty are NOT sent here —
 *  confirmed immutable once a schedule exists (docs/DEEP_DIVE_ADMIN_DIALOGS.md §2). */
export async function updateDoctorSchedule(input: EditScheduleInput): Promise<void> {
  await apiPost("/Medical/EditDoctorSchedule", {
    ID: input.id, Capacity: input.capacity, IntervalFrom: input.intervalFrom, IntervalTo: input.intervalTo,
    ConsultationPrice: input.consultationPrice, StatusID: input.statusId, EndDate: input.endDate, RoomId: input.roomId,
    PercentageTypeID: input.percentageTypeId, ExaminationPrice: input.examinationPrice, WeekDayID: input.weekDayId,
    HoldQuantity: input.holdQuantity,
  });
}

/** POST MoveReservationsToAnotherDoctor — moves ALL of today's reservations
 *  under one schedule to a new (same-specialty) doctor, no per-reservation
 *  selection (docs/DEEP_DIVE_ADMIN_DIALOGS.md §4). */
export async function moveReservationsToAnotherDoctor(params: {
  scheduleId: string; oldDoctorId: string; newDoctorId: string; from: string; to: string;
}): Promise<void> {
  await apiPost("/Medical/MoveReservationsToAnotherDoctor", {
    OldDoctoreID: params.oldDoctorId, // typo confirmed in the real API — not a typo on our side
    NewDoctorID: params.newDoctorId, From: params.from, To: params.to, DoctorScheduleId: params.scheduleId,
  });
}
