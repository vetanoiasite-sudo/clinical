/* Domain types + a PROVISIONAL role/permission model.
 *
 * Unlike the Transportation panel this architecture was copied from, the
 * clinical module's role model is NOT ported from the old Garas app — the
 * deep dive (docs/DEEP_DIVE_ROLES_PERMISSIONS.md) found the old app has
 * none: the three screens below "Clinic Admin" were gated by a hardcoded
 * `userId == "1"` check (not a real role), and every admin CRUD dialog
 * (add/edit doctor, schedule, specialty, room, move-schedule) has ZERO
 * gating at all. Both are flagged in README.md as needing a real product
 * decision, not something to silently copy.
 *
 * The four roles and the matrix below are this project's own proposal for
 * the new standalone app, shaped the same way as the Transportation panel's
 * (PANEL_ROLES / ALL_ROLES / ROLE_RANK / matrix / `can()`) so the two admin
 * panels stay consistent — but the ROLE NAMES and the PERMISSION SET are
 * clinical-specific and have not been confirmed with a backend/product
 * owner. Revisit once that decision is made. */

export type Role =
  | "clinic_admin"       // full access — the old "Clinic Admin" screens + all CRUD + treasury
  | "clinic_accountant"  // reports export scope + daily treasury
  | "clinic_staff"       // day-to-day booking, patient registration, move reservations
  | "reader";            // read-only

export const PANEL_ROLES: Role[] = ["clinic_admin", "clinic_accountant", "clinic_staff", "reader"];
export const ALL_ROLES: Role[] = [...PANEL_ROLES];
export const ROLE_RANK: Role[] = ["clinic_admin", "clinic_accountant", "clinic_staff", "reader"];

const ROLE_BY_NAME: ReadonlyMap<string, Role> = new Map(ALL_ROLES.map((r) => [r.toLowerCase(), r]));

/** Matched by name (trimmed + lowercased), not by id — same lesson the
 *  Transportation panel's role matching already learned (SQL Server CHAR
 *  padding + per-tenant casing differences break an exact `===`). */
export function toRole(name: string | null | undefined): Role | undefined {
  return name ? ROLE_BY_NAME.get(name.trim().toLowerCase()) : undefined;
}

export function isRole(name: string | null | undefined): boolean {
  return toRole(name) !== undefined;
}

export function rolesFromList(list: { RoleName?: string }[] | undefined): Role[] {
  const found = new Set((list ?? []).map((r) => toRole(r.RoleName)));
  return ROLE_RANK.filter((r) => found.has(r));
}

export const roleLabelKey: Record<Role, string> = {
  clinic_admin: "role.clinicAdmin",
  clinic_accountant: "role.clinicAccountant",
  clinic_staff: "role.clinicStaff",
  reader: "role.reader",
};

export type Permission =
  | "view.adminScreens"    // booking grid, tickets dashboard, reservation reports — the old userId=="1" gate
  | "manage.schedule"      // doctors-schedule admin grid + all 5 admin CRUD dialogs
  | "manage.treasury"      // open/close daily treasury
  | "export.allCreators"   // reports export respects the on-screen Creator filter instead of being forced to your own id
  | "register.patients";   // register new patient / move reservations

const ADMIN_PERMS: Permission[] = ["view.adminScreens", "manage.schedule", "manage.treasury", "export.allCreators", "register.patients"];

const matrix: Record<Role, Permission[]> = {
  clinic_admin: ADMIN_PERMS,
  clinic_accountant: ["view.adminScreens", "manage.treasury", "export.allCreators"],
  clinic_staff: ["view.adminScreens", "register.patients"],
  reader: [],
};

export function can(role: Role | undefined, perm: Permission): boolean {
  if (!role) return false;
  return matrix[role]?.includes(perm) ?? false;
}

export function canManageSchedule(role: Role | undefined): boolean {
  return can(role, "manage.schedule");
}

/* ---- Clinical domain types (docs/DATA_MODELS.md, docs/API_DOCUMENTATION.md) ---- */

export type ScheduleStatus = "active" | "on_leave" | "inactive";
export type PercentageType = "fixed" | "percentage";
export type ReservationType = "normal" | "park";
export type PatientGender = "male" | "female";

export interface Room {
  id: string;
  name: string;
  active: boolean;
  specialityId?: string;
  specialityName?: string;
  specialityNameAr?: string;
}

export interface Specialty {
  id: string;
  name: string;
  description?: string;
}

export interface Doctor {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  firstNameAr: string;
  middleNameAr?: string;
  lastNameAr: string;
  mobile: string;
  email?: string;
  active: boolean;
}

/** A doctor-schedule slot (`DoctorScheduleDTO` / `ScheduleByRoom` / `DoctorSchedule`).
 *  Immutability rule confirmed in docs/DEEP_DIVE_ADMIN_DIALOGS.md §2: once a
 *  schedule has an id, `doctorId`/`specialtyId`/`startDate` are locked — only
 *  status/room/weekday/hold/branch/prices/endDate stay editable. */
export interface DoctorSchedule {
  id: string;
  doctorId: string;
  doctorName: string;
  specialtyId: string;
  specialtyName: string;
  specialtyNameAr?: string;
  statusId: string;
  status: ScheduleStatus;
  roomId: string;
  roomName: string;
  weekDayId: string;
  /** A display string ("Sunday", "Monday", …) — neither real endpoint
   *  actually returns a 0-6 number, only this name (confirmed from
   *  doctor_schedule_by_room_model.dart's WeekdayName / get_doctor_schedule_
   *  by_doctor_model.dart's WeekDayName). */
  weekDayName?: string;
  holdQuantity: number;
  branchId?: string;
  branchName?: string;
  capacity: number;
  examinationPrice: number;
  consultationPrice: number;
  percentageTypeId?: string;
  percentageType?: PercentageType;
  intervalFrom: string; // "HH:mm:ss"
  intervalTo: string;
  startDate: string;
  endDate: string;
}

export interface Patient {
  id: string;
  name: string;
  mobile: string;
  identityNumber?: string;
  email?: string;
  nationalityId?: string;
  gender?: PatientGender;
  birthDate?: string;
}

export interface Reservation {
  id: string;
  doctorId: string;
  doctorScheduleId: string;
  roomId: string;
  serial: number;
  patientId: string;
  patientName: string;
  reservationDate: string;
  type: ReservationType;
  active: boolean;
  parentId?: string;
  /** Visit-history fields (doctor / specialty / room / visit kind / fee). */
  doctorName?: string;
  specialtyName?: string;
  specialtyNameAr?: string;
  roomName?: string;
  visitType?: string;
  amount?: number;
}

/** `DailyTreasury` (last_medical_daily_treasury_balance_model.dart) — note
 *  there is no single `createdAt`: an opening row's date is `creationDate`,
 *  a closing row's is `closingDate`; the backend also already computes
 *  `totalReceipts`/`reservationAmount` itself, not something to re-derive
 *  from opening/closing balance client-side (confirmed 2026-11-12). */
export interface TreasuryRecord {
  id: string;
  posNumberId: string;
  posNumberName?: string;
  isOpeningBalance: boolean;
  openingBalance?: number;
  closingBalance?: number;
  totalReceipts?: number;
  reservationAmount?: number;
  difference?: number;
  createdByName: string;
  creationDate?: string;
  closingDate?: string;
}

export interface TicketOrder {
  id: string;
  serial: string;
  creatorId: string;
  creatorName: string;
  patientName: string;
  doctorName: string;
  amount: number;
  status: "pending" | "completed" | "cancelled";
  createdAt: string;
}
