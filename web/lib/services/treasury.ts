/* Daily treasury service — docs/API_DOCUMENTATION.md "Daily treasury" (#24-34),
 * clinical-POS variant only (the generic /Pos/* endpoints are out of scope).
 *
 * 2026-11-12: re-verified against last_medical_daily_treasury_balance_model.dart
 * — the assumed shape was wrong in several ways: no `CreatedById` field at
 * all (only `CreatedBy`, an opaque id this app doesn't need to expose),
 * no single `CreatedAt` (an opening row's date is `CreationDate`, a closing
 * row's is `ClosingDate`), and the backend already computes `TotalReceipts`/
 * `ReservationAmount` itself rather than this client deriving them from
 * opening/closing balance (which Treasury.tsx had been doing, and wrongly). */
import type { TreasuryRecord } from "@/lib/types";
import { apiGet, apiPost } from "@/lib/api/client";

interface TreasuryRow {
  Id: string | number; PosNumberId?: string | number; PosNumberName?: string; IsOpeningBalance?: boolean;
  OpeningBalance?: number; ClosingBalance?: number; TotalReceipts?: number; ReservationAmount?: number;
  Difference?: number; CreatedByName?: string; CreationDate?: string; ClosingDate?: string;
}
function toRecord(r: TreasuryRow): TreasuryRecord {
  return {
    id: String(r.Id), posNumberId: String(r.PosNumberId ?? ""), posNumberName: r.PosNumberName,
    isOpeningBalance: r.IsOpeningBalance ?? false,
    openingBalance: r.OpeningBalance, closingBalance: r.ClosingBalance,
    totalReceipts: r.TotalReceipts, reservationAmount: r.ReservationAmount, difference: r.Difference,
    createdByName: r.CreatedByName ?? "", creationDate: r.CreationDate, closingDate: r.ClosingDate,
  };
}

/** POST AddMedicalOpenBalance. */
export async function openTreasury(posNumberId: string, openingBalance: number): Promise<string> {
  const res = await apiPost<unknown>("/Medical/AddMedicalOpenBalance", { PosNumberId: posNumberId, OpeningBalance: openingBalance, type: "clinical" });
  return String((res as { ID?: string | number }).ID ?? "");
}

/** POST AddMedicalClosingBalance. */
export async function closeTreasury(id: string, closingBalance: number): Promise<void> {
  await apiPost("/Medical/AddMedicalClosingBalance", { ID: id, ClosingBalance: closingBalance });
}

/** GET GetMedicalDailyTreasuryBalance — the latest record for a POS number. */
export async function getLastTreasury(posNumberId?: string): Promise<TreasuryRecord | null> {
  const res = await apiGet<TreasuryRow | null>("/Medical/GetMedicalDailyTreasuryBalance", { PosNumberId: posNumberId, Type: "clinical" });
  return res.Data ? toRecord(res.Data) : null;
}

/** GET GetAllMedicalDailyTreasuryBalance — paginated history. */
export async function getTreasuryHistory(params: { posNumberId?: string; from?: string; to?: string; currentPage: number; numberOfItemsPerPage: number }): Promise<TreasuryRecord[]> {
  const res = await apiGet<TreasuryRow[]>("/Medical/GetAllMedicalDailyTreasuryBalance", {
    PosNumberId: params.posNumberId, From: params.from, To: params.to, Type: "clinical",
    CurrentPage: params.currentPage, NumberOfItemsPerPage: params.numberOfItemsPerPage,
  });
  return (res.Data ?? []).map(toRecord);
}

/** POST AddPosNumber — register a new POS/cashier number. */
export async function addPosNumber(posNumber: string): Promise<string> {
  const res = await apiPost<unknown>("/Medical/AddPosNumber", { POSNumber: posNumber });
  return String((res as { ID?: string | number }).ID ?? "");
}

/** GET GetPosNumberDDL — uses its own `PosNumberDdlModel` (plain `Data`
 *  array, NOT the shared `DoctorScheduleDDLModel`/`DDLList` the other
 *  catalog dropdowns use), but still `ID` (all caps) per item. */
export async function getPosNumbers(): Promise<{ id: string; name: string }[]> {
  const res = await apiGet<{ ID: string | number; Name: string }[]>("/Medical/GetPosNumberDDL");
  return (res.Data ?? []).map((r) => ({ id: String(r.ID), name: r.Name }));
}
