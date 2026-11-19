/* Clinical Reservation Reports service.
 *
 * The list endpoint behind this screen was flagged, not fully confirmed, by
 * the deep dive: `GetSalesOfferListForMedical` was observed live with
 * `SalesOfferClassifiction: ExtClinics` but the exact clinic screen that
 * calls it wasn't traced (docs/API_DOCUMENTATION.md, "Related but not
 * confirmed as clinic-specific"). This is the best-available candidate —
 * flagged here again rather than presented as settled.
 *
 * 2026-11-12: traced the real parseModel anyway — `clinical_provider.dart`
 * has no caller for this endpoint, but `internal_ticket_provider.dart` has
 * one (`getSalesOfferListInternalTicket`, same OfferType-based reuse pattern
 * as tickets.ts) using `SalesForceMyOffersListModel.fromJson`
 * (sales_force_dashboard_offers_list_model.dart). That model is a huge
 * GENERIC "sales offer" shape (clients/projects/contracts — not
 * clinic-specific at all), and structurally its list is NOT under `Data`:
 * it's `SalesOfferList.SalesOfferList` at the response ROOT (a `SalesOfferList`
 * object, sibling of `Result`, whose OWN `SalesOfferList` key is the actual
 * array — confirmed from the nested `SalesOffer.fromJson` call). Adjusted the
 * envelope read and the field names that DO exist in that generic model
 * (`Id` lowercase-d, `OfferSerial`, `CreatedBy`, `CreatorName`, `ClientName`,
 * `OfferAmount`, `CreationDate`). The model has NO doctor concept at all —
 * `DoctorName`/`PatientName` stay read defensively as still-unconfirmed,
 * same honest flag as before, not claiming victory on exactly how clinic
 * data rides this generic shape. */
import type { TicketOrder } from "@/lib/types";
import { apiGet } from "@/lib/api/client";

interface OrderRow {
  Id: string | number; OfferSerial?: string; CreatedBy?: string | number; CreatorName?: string;
  ClientName?: string; DoctorName?: string; OfferAmount?: number; Status?: string; CreationDate?: string;
}
function toOrder(r: OrderRow): TicketOrder {
  const status = (r.Status ?? "").toLowerCase();
  return {
    id: String(r.Id), serial: r.OfferSerial ?? "", creatorId: String(r.CreatedBy ?? ""), creatorName: r.CreatorName ?? "",
    patientName: r.ClientName ?? "", doctorName: r.DoctorName ?? "", amount: r.OfferAmount ?? 0,
    status: status === "completed" ? "completed" : status === "cancelled" ? "cancelled" : "pending",
    createdAt: r.CreationDate ?? "",
  };
}

export async function getReportOrders(params: {
  creatorId?: string; branchId?: string; clientName?: string; from?: string; to?: string;
  currentPage: number; numberOfItemsPerPage: number;
}): Promise<TicketOrder[]> {
  const res = await apiGet<unknown>("/Medical/GetSalesOfferListForMedical", {
    CreatorId: params.creatorId, BranchId: params.branchId, ClientName: params.clientName,
    From: params.from, To: params.to, CurrentPage: params.currentPage, NumberOfItemsPerPage: params.numberOfItemsPerPage,
  });
  const wrapper = (res as unknown as { SalesOfferList?: { SalesOfferList?: OrderRow[] } }).SalesOfferList;
  return (wrapper?.SalesOfferList ?? []).map(toOrder);
}

const OFFER = { OfferType: "ExtClinics", OfferTypeReturn: "ExtClinics Return" };

/** The caller resolves `userId` per the §4 rule above — pass the current
 *  user's own id for everyone except `export.allCreators` roles, who pass
 *  whatever the on-screen Creator filter currently holds.
 *
 *  2026-11-12: confirmed, no longer a guess — `getMedicalOffersReportExcelHandler`
 *  in internal_ticket_provider.dart sends exactly these headers (lowercase
 *  `from`/`to`, not `From`/`To`) and parses with `ExcelModel.fromJson`
 *  (excel_model.dart): `{Result, Errors, Data: <string>}`, a plain URL. */
export async function exportOrdersExcel(params: { from: string; to: string; userId?: string }): Promise<string | null> {
  const res = await apiGet<unknown>("/Medical/GetSalesOfferForStoreExcel", { ...OFFER, from: params.from, to: params.to, UserId: params.userId });
  return typeof res.Data === "string" ? res.Data : null;
}

/** Confirmed against `medicalOffersReportPDFHandler` in
 *  internal_ticket_provider.dart — `FromDate`/`ToDate` (unlike Excel's
 *  lowercase `from`/`to`), same `ExcelModel` response shape. */
export async function exportOrdersPdf(params: { fromDate: string; toDate: string; userId?: string }): Promise<string | null> {
  const res = await apiGet<unknown>("/Medical/GetSalesOfferForStoreForAllUsersPDF", { ...OFFER, FromDate: params.fromDate, ToDate: params.toDate, UserId: params.userId });
  return typeof res.Data === "string" ? res.Data : null;
}
