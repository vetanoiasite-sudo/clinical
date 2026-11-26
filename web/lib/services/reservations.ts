/* Reservations service — docs/API_DOCUMENTATION.md "Reservations" (#15-21),
 * docs/DEEP_DIVE_BUSINESS_LOGIC.md points 2, 6. */
import type { Reservation } from "@/lib/types";
import { apiGet, apiPost } from "@/lib/api/client";

/** The write-side `Type` field accepted by `AddMedicalReservation` — confirmed
 *  from the `ReservationType` class in clinical_provider.dart (2026-11-12).
 *  NOT the same concept as `Reservation.type` in lib/types.ts ("normal"/
 *  "park", a read-side classification `toReservation()` derives from
 *  `PatientTypeID`): this one is the literal string the backend expects for
 *  what KIND of visit is being booked. `AddReservationInput.type` had been
 *  typed as that unrelated `ReservationType` import, which happened to
 *  type-check (both are string unions) but would have sent "normal"/"park"
 *  into a field the backend only recognizes as one of these four. */
export type MedicalReservationType = "Examination" | "Consultation" | "Addons" | "Return";

/** `MedicalReservationDataList.fromJson` exactly — note `ID` (all caps,
 *  2026-11-12 fix: was `Id`), confirmed alongside the same bug in every
 *  write-response reader (see lib/api/client.ts's Envelope note).
 *
 *  2026-11-12: also fixed a second, bigger bug found while building the Add
 *  Reservation dialog — the list was being read straight off `Data`, but
 *  `GetMedicalReservationListModel.fromJson` wraps it one level deeper, at
 *  `Data.MedicalReservationList` (confirmed from
 *  get_medical_reservation_list_model.dart's `DataMedicalReservation`). Every
 *  real call would have silently returned nothing. */
interface ReservationRow {
  ID: string | number; DoctorID?: string | number; DoctorScheduleID?: string | number; Room?: string | number;
  Serial?: number; PatientID?: string | number; PatientName?: string; ReservationDate?: string;
  PatientTypeID?: string | number; Active?: boolean; ParentID?: string | number;
  DoctorName?: string; SpecialtyName?: string; SpecialtyNameAr?: string; RoomName?: string; Type?: string; Amount?: number;
}
function toReservation(r: ReservationRow): Reservation {
  return {
    id: String(r.ID), doctorId: String(r.DoctorID ?? ""), doctorScheduleId: String(r.DoctorScheduleID ?? ""),
    roomId: String(r.Room ?? ""), serial: r.Serial ?? 0, patientId: String(r.PatientID ?? ""),
    patientName: r.PatientName ?? "", reservationDate: r.ReservationDate ?? "",
    type: r.PatientTypeID === "1" ? "park" : "normal", active: r.Active ?? true,
    parentId: r.ParentID ? String(r.ParentID) : undefined,
    doctorName: r.DoctorName, specialtyName: r.SpecialtyName, specialtyNameAr: r.SpecialtyNameAr,
    roomName: r.RoomName, visitType: r.Type, amount: r.Amount,
  };
}

/** GET GetMedicalReservationList — paginated, many filters. `specialtyId`/
 *  `reservationTypes` ("Examination"/"Consultation"/"Addons"/"Return", or a
 *  comma-separated list per `ReservationType` in clinical_provider.dart) and
 *  `parentId` were added 2026-11-12 for the Add Reservation dialog's
 *  "pick the earlier examination" step (consultations require a parent). */
export async function getReservations(params: {
  doctorId?: string; startDate?: string; endDate?: string; doctorScheduleId?: string; serial?: string;
  patientId?: string; room?: string; specialtyId?: string; reservationTypes?: string; parentId?: string;
  currentPage?: number; numberOfItemsPerPage?: number;
}): Promise<Reservation[]> {
  const res = await apiGet<{ MedicalReservationList?: ReservationRow[] }>("/Medical/GetMedicalReservationList", {
    DoctorID: params.doctorId, StartDate: params.startDate, EndDate: params.endDate,
    DoctorScheduleID: params.doctorScheduleId, Serial: params.serial, PatientID: params.patientId,
    Room: params.room, SpecialtyID: params.specialtyId, ReservationTyps: params.reservationTypes, ParentID: params.parentId,
    currentPage: params.currentPage, numberOfItemsPerPage: params.numberOfItemsPerPage,
  });
  return (res.Data?.MedicalReservationList ?? []).map(toReservation);
}

/** GET GetListOfSerialReserved — already-used serial numbers for a schedule/
 *  day, used to compute the next free serial client-side (same algorithm the
 *  old app used, docs/DEEP_DIVE_BUSINESS_LOGIC.md point 2). */
export async function getReservedSerials(params: { doctorId?: string; doctorScheduleId?: string; dayDate?: string }): Promise<number[]> {
  const res = await apiGet<number[]>("/Medical/GetListOfSerialReserved", {
    DoctorID: params.doctorId, DoctorScheduleID: params.doctorScheduleId, DayDate: params.dayDate,
  });
  return res.Data ?? [];
}

export interface AddReservationInput {
  doctorId: string; serial: number; reservationDate: string; patientId: string; patientTypeId: string;
  doctorScheduleId: string; roomId: string; paymentMethodId?: string; cardNumber?: string; parentId?: string;
  type?: MedicalReservationType;
  items?: { inventoryItemId: string; inventoryItemCategoryId: string; itemPrice: string; quantity: number }[];
}

/** POST AddMedicalReservation — books a normal reservation. */
export async function addReservation(input: AddReservationInput): Promise<string> {
  const res = await apiPost<unknown>("/Medical/AddMedicalReservation", {
    DoctorID: input.doctorId, Serial: input.serial, ReservationDate: input.reservationDate,
    PatientID: input.patientId, PatientTypeID: input.patientTypeId, DoctorScheduleID: input.doctorScheduleId,
    RoomId: input.roomId, Active: true, PaymentMethodId: input.paymentMethodId, CardNumber: input.cardNumber,
    ParentID: input.parentId, Type: input.type,
    InventoryItemAndCategoryList: input.items?.map((i) => ({
      InventoryItemId: i.inventoryItemId, InventoryItemCategoryID: i.inventoryItemCategoryId, ItemPrice: i.itemPrice, Quantity: i.quantity,
    })),
  });
  return String((res as { ID?: string | number }).ID ?? "");
}

/** POST AddMedicalReservation with NumberOfTickets + PatientTypeID forced to
 *  "1" — a "park"/queued reservation. The PatientTypeID='1' hardcode is
 *  confirmed exact source behaviour (docs/DEEP_DIVE_BUSINESS_LOGIC.md point 6),
 *  not flagged as a bug to avoid, so it is replicated here deliberately. */
export async function addParkReservation(input: Omit<AddReservationInput, "patientTypeId"> & { numberOfTickets: number }): Promise<string> {
  const res = await apiPost<unknown>("/Medical/AddMedicalReservation", {
    DoctorID: input.doctorId, Serial: input.serial, ReservationDate: input.reservationDate,
    PatientID: input.patientId, PatientTypeID: "1", DoctorScheduleID: input.doctorScheduleId,
    RoomId: input.roomId, Active: true, PaymentMethodId: input.paymentMethodId, CardNumber: input.cardNumber,
    ParentID: input.parentId, Type: input.type,
  }, { NumberOfTickets: input.numberOfTickets });
  return String((res as { ID?: string | number }).ID ?? "");
}

/** POST MoveReservationListToAnotherSchedule — a hand-picked subset of
 *  today's reservations to a different schedule (3-step picker: doctor, date,
 *  target schedule). Distinct from moveReservationsToAnotherDoctor in
 *  lib/services/doctorSchedule.ts, which moves ALL of a schedule's
 *  reservations with no per-row selection. */
export async function moveReservationListToAnotherSchedule(params: {
  reservations: { reservationId: string; serial: number }[]; oldScheduleId: string; newScheduleId: string; newReservationDate: string;
}): Promise<void> {
  await apiPost("/Medical/MoveReservationListToAnotherSchedule", {
    ReservationsWithSerialList: params.reservations.map((r) => ({ ReservationID: r.reservationId, Serial: r.serial })),
    OldScheduleID: params.oldScheduleId, NewScheduleID: params.newScheduleId, NewReservationDate: params.newReservationDate,
  });
}
