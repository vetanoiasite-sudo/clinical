/* Query key factory — same purpose/shape as the Transportation panel's
 * lib/query/keys.ts: one place per family so a write's invalidation can
 * never drift from the key its list was cached under. */
export const qk = {
  doctorSchedule: {
    all: ["doctorSchedule"] as const,
    /** getDoctorScheduleByRoomHandler — the admin by-room grid. */
    byRoom: (params: { day: string; currentPage: number; numberOfItemsPerPage: number; searchKey?: string }) =>
      ["doctorSchedule", "byRoom", params] as const,
    /** getDoctorScheduleByDoctorName — the day-to-day booking grid. */
    byDoctor: (params: { day: string; specialtyId?: string; searchKey?: string }) =>
      ["doctorSchedule", "byDoctor", params] as const,
    /** getScheduleTableByWeek — the read-only external weekly table. */
    byWeek: (params: { from?: string; to?: string; specialtyId?: string; doctorId?: string; branchId?: string }) =>
      ["doctorSchedule", "byWeek", params] as const,
    /** getDoctorScheduleHandler — flat list, used by the move-reservation target picker. */
    flat: (params: { dayDate?: string; specialtyId?: string; doctorId?: string }) =>
      ["doctorSchedule", "flat", params] as const,
  },

  reservations: {
    all: ["reservations"] as const,
    /** Serial → patient name for one schedule/day (slot picker). */
    slotPatients: (params: { doctorScheduleId: string; day: string }) => ["reservations", "slotPatients", params] as const,
    /** A patient's full visit history (Patients page). */
    history: (patientId: string) => ["reservations", "history", patientId] as const,
    list: (params: { doctorId?: string; startDate?: string; endDate?: string; doctorScheduleId?: string; serial?: string }) =>
      ["reservations", "list", params] as const,
    /** Already-used serial numbers for a schedule/day — next-free-serial calc. */
    serials: (params: { doctorId?: string; doctorScheduleId?: string; dayDate?: string }) =>
      ["reservations", "serials", params] as const,
    /** A patient's prior Examination reservations with a doctor — the Add
     *  Reservation dialog's "pick the earlier examination" step for consultations. */
    parentOptions: (params: { doctorId?: string; patientId?: string }) =>
      ["reservations", "parentOptions", params] as const,
    /** Today's movable reservations under one schedule — the Move
     *  Reservations dialog's left-hand picker. */
    movable: (doctorScheduleId: string) => ["reservations", "movable", doctorScheduleId] as const,
  },

  rooms: {
    all: ["rooms"] as const,
    list: (params: { searchKey?: string; currentPage: number; numberOfItemsPerPage: number; branchId?: string }) =>
      ["rooms", "list", params] as const,
  },

  specialties: {
    all: ["specialties"] as const,
    list: (doctorId?: string) => ["specialties", "list", doctorId ?? null] as const,
  },

  doctors: {
    all: ["doctors"] as const,
    options: (params: { specialtyId?: string; searchKey?: string }) => ["doctors", "options", params] as const,
  },

  patients: {
    all: ["patients"] as const,
    options: (name?: string) => ["patients", "options", name ?? null] as const,
    list: (searchKey?: string) => ["patients", "list", searchKey ?? null] as const,
  },

  treasury: {
    all: ["treasury"] as const,
    last: (posNumberId?: string) => ["treasury", "last", posNumberId ?? null] as const,
    history: (params: { posNumberId?: string; from?: string; to?: string; currentPage: number; numberOfItemsPerPage: number }) =>
      ["treasury", "history", params] as const,
  },

  tickets: {
    all: ["tickets"] as const,
    dashboard: (params: { year: number; month?: number; day?: number; from?: string; to?: string }) =>
      ["tickets", "dashboard", params] as const,
    topDoctors: (params: { year: number; month?: number; day?: number; creatorId?: string; from?: string; to?: string }) =>
      ["tickets", "topDoctors", params] as const,
    categories: (params: { year: number; month?: number; day?: number; creatorId?: string; from?: string; to?: string }) =>
      ["tickets", "categories", params] as const,
    doctorEarnings: (params: { year: number; month: number; specialtyId?: string; from?: string; to?: string }) =>
      ["tickets", "doctorEarnings", params] as const,
  },

  reports: {
    all: ["reports"] as const,
    orders: (params: { creatorId?: string; branchId?: string; clientName?: string; from?: string; to?: string; currentPage: number; numberOfItemsPerPage: number }) =>
      ["reports", "orders", params] as const,
  },

  settings: {
    workingHours: ["settings", "workingHours"] as const,
    features: ["settings", "features"] as const,
  },

  catalog: {
    percentageTypes: ["catalog", "percentageTypes"] as const,
    scheduleStatuses: ["catalog", "scheduleStatuses"] as const,
    weekDays: ["catalog", "weekDays"] as const,
    allRooms: (branchId?: string) => ["catalog", "allRooms", branchId ?? null] as const,
    nationalities: ["catalog", "nationalities"] as const,
    posNumbers: ["catalog", "posNumbers"] as const,
    branches: ["catalog", "branches"] as const,
    paymentMethods: ["catalog", "paymentMethods"] as const,
    patientTypes: ["catalog", "patientTypes"] as const,
  },
} as const;
