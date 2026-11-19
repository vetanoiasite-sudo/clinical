/* Clinic Settings — this project's own addition, no real-app equivalent.
 * Backs the /Settings screen: working hours are PER WEEKDAY, since a clinic
 * can close entirely on a given day (a standing weekly holiday) or simply
 * open different hours on different days. */
import { apiGet, apiPost } from "@/lib/api/client";

export interface WorkingHoursRow {
  weekDayId: string;
  weekDayName: string;
  weekDayNameAr: string;
  isWorkingDay: boolean;
  openingTime: string; // "HH:MM"
  closingTime: string;
}

interface WorkingHoursRowRaw {
  WeekDayId?: string | number;
  WeekDayName?: string;
  WeekDayNameAr?: string;
  IsWorkingDay?: boolean;
  OpeningTime?: string;
  ClosingTime?: string;
}

export async function getWorkingHours(): Promise<WorkingHoursRow[]> {
  const res = await apiGet<WorkingHoursRowRaw[]>("/Settings/GetWorkingHours");
  return (res.Data ?? []).map((r) => ({
    weekDayId: String(r.WeekDayId ?? ""),
    weekDayName: r.WeekDayName ?? "",
    weekDayNameAr: r.WeekDayNameAr ?? "",
    isWorkingDay: r.IsWorkingDay ?? true,
    openingTime: (r.OpeningTime ?? "08:00:00").slice(0, 5),
    closingTime: (r.ClosingTime ?? "20:00:00").slice(0, 5),
  }));
}

export async function updateWorkingHours(rows: WorkingHoursRow[]): Promise<void> {
  await apiPost("/Settings/UpdateWorkingHours", {
    Days: rows.map((r) => ({
      WeekDayId: Number(r.weekDayId),
      IsWorkingDay: r.isWorkingDay,
      OpeningTime: `${r.openingTime}:00`,
      ClosingTime: `${r.closingTime}:00`,
    })),
  });
}

/** Which optional modules this clinic actually has — a clinic without a
 *  pharmacy or an operating room shouldn't have to deal with one. Off by
 *  default; the admin turns on what THIS clinic has. */
export interface ClinicFeature {
  featureKey: string;
  name: string;
  nameAr: string;
  isEnabled: boolean;
}

interface ClinicFeatureRaw {
  FeatureKey?: string;
  Name?: string;
  NameAr?: string;
  IsEnabled?: boolean;
}

export async function getFeatures(): Promise<ClinicFeature[]> {
  const res = await apiGet<ClinicFeatureRaw[]>("/Settings/GetFeatures");
  return (res.Data ?? []).map((r) => ({
    featureKey: r.FeatureKey ?? "",
    name: r.Name ?? "",
    nameAr: r.NameAr ?? "",
    isEnabled: r.IsEnabled ?? false,
  }));
}

export async function updateFeatures(rows: ClinicFeature[]): Promise<void> {
  await apiPost("/Settings/UpdateFeatures", {
    Features: rows.map((r) => ({ FeatureKey: r.featureKey, IsEnabled: r.isEnabled })),
  });
}
