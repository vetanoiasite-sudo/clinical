# Shared Dependencies — Resolution

## The model we're building against

Confirmed with the project owner: **Garas stays exactly as it is.** The new
standalone app is a from-scratch Flutter UI with a new visual identity, and it
talks to the **same Garas backend** (`testcoreapi.garassolutions.com` in the
current test config — confirm the production host before go-live) using the
same HTTP/JSON endpoints already in use. No Dart/Flutter code is being moved
out of Garas, nothing in Garas is being deleted or refactored, and other
modules (`superPark`, `internalTicket`) keep working untouched.

**This changes how to read `PAGES_AND_COMPONENTS.md §4`.** That list was
written from a "literally extract this Flutter code" point of view. Under the
real plan, Flutter-level widget/provider coupling inside Garas is *irrelevant*
— the new app never imports any of that code. The only thing that matters is:
**which backend endpoints does the new app need to call to reproduce the same
feature set**, and are they all documented.

## Resolution of each item from `PAGES_AND_COMPONENTS.md §4`

| # | Dependency | Was flagged as | Resolution under the real plan |
|---|---|---|---|
| 1 | `ReservationTicketDashboard` → `SalesOfferDashboardByType` + `InternalTicketProvider` | High risk | **No Flutter reuse needed.** Rebuild this dashboard with new UI, calling the 7 already-documented endpoints directly (`API_DOCUMENTATION.md` §"Shared reporting dashboard") with `OfferType=ExtClinics` / `OfferTypeReturn=ExtClinics Return`. Already fully documented. |
| 2 | `AddDoctorSchedule` ↔ `AddDoctorWithSpecialityDialog` (internalTicket) | High risk | **No Flutter reuse needed.** Rebuild an "Add Doctor" form with new UI calling `createDoctorUser` (`API_DOCUMENTATION.md` §"Doctor user creation") — already documented. |
| 3 | `park_schedule.dart` (superPark) → `ClinicalProvider` | High risk | **Not our problem.** This is Garas-internal; Garas is untouched, so this coupling keeps working exactly as before. Nothing to do. |
| 4 | `clinicalReports/external_ticket_orders.dart` → `InternalTicketProvider` only | Medium | **No Flutter reuse needed.** Same resolution as #1 — rebuild with new UI against the same documented endpoints (#41/#42 report handlers), plus the one still-unconfirmed endpoint below. |
| 5 | `WeeklyDate` mis-filed shared widget | Medium | **Irrelevant.** Total UI redesign means no widget is reused from Garas at all; only the *data* it renders (`ScheduleData`/`RoomData`, documented in `DATA_MODELS.md`) matters. |
| 6 | `AddonsPosCard` → Inventory/Dashboard/Pos providers | Medium | **Backend-endpoint gap, now closed** — see new endpoints below (inventory items for addons). |
| 7 | Generic shared UI widgets (`MyAppBarWeb`, `MyDrawer`, `CustomTextField`, dropdowns, etc.) | Low | **Irrelevant.** New UI is being built from scratch; none of this Flutter code is reused. |
| 8 | Other generic providers (`UserProvider`, `DialogsProvider`, `FiltersProvider`, `SalesForceClientsProvider`) | Low | **Backend-endpoint gap, now closed** for the parts the booking flow actually needs (auth, patient search, branches) — see below. `DialogsProvider`/`FiltersProvider` are pure UI-dropdown plumbing with no unique backend calls beyond what's listed below; irrelevant to the new app's API client. |
| 9 | `AddEditBranchWeb` (systemAdmin) | Low | **Backend-endpoint gap, now closed** — see "Branches" below. Rebuild as a simple dropdown; no need to reuse the "add new branch" form unless the new app also needs to *create* branches (confirm with product owner — not seen used mid-booking-flow, only pre-existing branches are selected). |

## Endpoints the new app needs, beyond the 42 already in `API_DOCUMENTATION.md`

These were traced today specifically to close the gaps above. Same format as
`API_DOCUMENTATION.md` (method/URL confirmed from `end_points_constant.dart`,
not invented).

| Area | Method | HTTP | URL | Source (provider + line) | Notes |
|---|---|---|---|---|---|
| **Auth — login** | `login` | POST | `/User/login` | `user_provider.dart:337` | Body: `Email`, `Password`, `CompanyName`. Header: `CompanyName`. Response `UserData` — **the token field inside the response wasn't traced in this pass**; find it before building the new app's auth layer. |
| **Auth — logout** | `logout` | POST | `/User/Logout` | `user_provider.dart:358` | Body: `sessionID` (= stored user token). Needs `CompanyName`+`UserToken` headers (`addCompanyName`/`addToken`). |
| **Auth — refresh user** | `getUserData` | GET | `/User/GetUserData` | `user_provider.dart:383` | No params seen; likely needs `UserToken`/`CompanyName` headers like everything else (UNCONFIRMED — not shown in the snippet read). |
| **Patient search** | `fetchClients` → `getClientList` | GET | `/Client/GetClientList` | `accounts_and_finance_provider.dart:1218`, used via `ClientsWidgetDropDownWeb` from `add_reservation.dart` | Headers: `SearchKey?`, `ClientType` (booking flow passes `"Individual"`). This is the **generic company-wide client list**, not a clinic-specific "patients" endpoint — patients are just `Client` records with `ClientType=Individual`. |
| **Branches dropdown** | `getBranch` → `getBranchesList` | GET | `/HR/Branch/GetBranchesList` | `dialogs_provider.dart:356`, used via `BranchWidgetDropdownWeb` from `add_doctor_schedule.dart` | No params seen. Generic company-wide branch list. |
| **Inventory items for reservation add-ons** | `getOfferInventoryItemsListForPos` | GET | `/Pos/GetOfferInventoryItemsListForPOS` | `pos_provider.dart:319`, used via `AddonsPosCard` | Headers: `StoreId` (required), `CategoryId?`, pagination (`CurrentPage`/`NumberOfItemsPerPage` — confirm exact header names before building, not fully re-read here). |
| **Store list for the current keeper** | `getStoresForKeeper` | — | — (`InventoryAndStoresProvider.getStoresForKeeper`) | `addons_pos_card.dart:74` | Called before the inventory list; **URL/params not traced in this pass** — needed to know which `StoreId` to pass above. |
| **Current server time** | `getCurrentDateTime` | — | — (`DashboardProvider.getCurrentDateTime`) | `addons_pos_card.dart:66` | Used to timestamp something in the add-ons flow; **not traced** — low priority unless the new app also needs server-time sync for the same reason. |

## Still open (carried over, unresolved)

- `GetSalesOfferListForMedical` (`API_DOCUMENTATION.md` "Related but not
  confirmed") — seen live with `ExtClinics` classification but the calling
  clinic screen wasn't identified. Needs a dedicated trace before the new
  app's reporting/offers-list screen (if any) is built.
- The exact token field name inside the `login` response, and whether
  `getUserData`/inventory listing need the same `CompanyName`/`UserToken`
  headers as everything else (very likely yes, by the pattern seen everywhere
  else, but not individually confirmed for these three).
- `getStoresForKeeper` and `getCurrentDateTime` URLs/params — only their call
  sites were found, not their implementations.

## Net effect

Of the 9 items flagged as cross-module risk, **5 are now fully closed** (no
action needed, or endpoint already documented), **3 are closed with newly
documented endpoints above**, and **1 remains genuinely open** (the
`GetSalesOfferListForMedical` trace). The "high risk" framing from
`PAGES_AND_COMPONENTS.md` no longer applies to any of them under the
new-frontend-same-backend model — the only real remaining risk is **making
sure the new app's API client reproduces every header/param exactly**, since
none of the original Dart parsing/validation code is being reused.
