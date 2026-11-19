# Project Overview — Clinical Reservation Module (Garas ERP)

> Source analyzed: `garas-app-flutter` (Flutter/Dart), app name `garas`, version `1.7.6+76`.
> This document is read-only reverse-engineering output. No source file was modified.

## 1. System Purpose

The `clinicalReservation` module is a **clinic/outpatient scheduling and reservation subsystem** embedded inside a much larger, monolithic Flutter ERP application ("Garas ERP System") that also covers transportation, HR, hotel reservations, POS, maintenance, purchasing, inventory, and more. Within the clinic domain it supports:

- Managing **doctors**, **examination rooms**, and recurring **doctor schedules** (which doctor sees patients in which room, on which weekdays, between which hours, at what price).
- Registering **patients** and booking **reservations** (examination/consultation "tickets") against a doctor's schedule slot, with a serial/queue-number system.
- **Moving** reservations or whole schedules between doctors/rooms.
- Managing a **daily cash treasury** per POS/clinic (opening balance, closing balance, running history) tied to reservation payments.
- A **weekly schedule board** for external client-facing lookups of doctor availability.
- A **reporting dashboard** for clinic "tickets" (reservations), which is **shared code** with the unrelated `internalTicket` module (see §5).
- A **navigation hub dashboard** with department cards (Rays, Lab, Pharmacy, Emergency, etc.) that are UI-only placeholders today (no backing feature) — see `FEATURES.md`.

## 2. High-Level Architecture

- **Framework:** Flutter (web-capable; this session ran it with `flutter run -d chrome`), Dart SDK `^3.11.3`.
- **State management:** [`provider`](https://pub.dev/packages/provider) package. The app registers a flat, app-wide `MultiProvider` in `lib/main.dart`; `ClinicalProvider` and `InternalTicketProvider` are both registered there as global `ChangeNotifierProvider`s (confirmed at `lib/main.dart:119,121`). There is **no module-level scoping** — any screen in the app can read/write `ClinicalProvider` state.
- **Networking:** A custom `HttpHelper` class (`lib/DataAccessLayer/http_helper.dart`) wraps the `http` package with `getApi`/`postApi`/`putApi`/`deleteMultipartRequestApi` plus a higher-level `getData`/`postData`/`postMultipartRequestData` that auto-parses a JSON response into typed models via a `parseModel` factory callback. Every request logs full request/response detail to the console (`print`), which is a pre-existing debugging pattern, not something added for this analysis.
  - Base host: `ApiUrl.apiUrlCoreApiNewPart1` in `lib/DataAccessLayer/api_url.dart`, currently set to `testcoreapi.garassolutions.com` (a *test* backend; other commented-out values show production/staging hosts exist for "Garas", "St Mark", "Transportation", "Pharma").
  - Auth: GET requests via `getData` always attach `CompanyName` and `UserToken` headers read from `SharedPreferences`. POST/PUT/multipart requests attach them only when the caller passes `addCompanyName: true` / `addToken: true` (both `true` on essentially every write call observed in the clinical module).
  - Response envelope convention (used by almost every model in this module): `{ "Result": bool, "Errors": [...], "Data": {...} | [...], "PaginationHeader": {...} }`. `PaginationHeader` (currentPage/itemsPerPage/totalItems/totalPages) appears on list endpoints.
- **Bootstrapping pattern:** Every clinical screen's `initState` calls the shared `getPublicData({context, getData})` helper (`lib/DataAccessLayer/get_public_data.dart`), which blocks until `UserProvider.fetchUserData` has succeeded (retrying every 1s), then runs the screen's own `getData()` callback on the next frame. This is an **app-wide** pattern, not clinical-specific.
- **Navigation:** Named routes via a single large `switch` in `lib/navigationHelper/routing/router.dart`, with route name string constants centralized in `lib/navigationHelper/routing/route_names.dart`. Only a handful of clinical screens are top-level named routes (see `PAGES_AND_COMPONENTS.md` for the full list); most dialogs/sub-screens are opened with `showDialog`/`Navigator.push` directly from a parent screen, not via named routes.
- **Service locator:** [`get_it`](https://pub.dev/packages/get_it) (`lib/navigationHelper/locator.dart`) registers a single lazy singleton, `NavigationService`, used so that non-widget code (e.g. `ClinicalProvider`) can still obtain a `BuildContext` (`locator<NavigationService>().navigatorKey.currentContext`). This is how `ClinicalProvider`'s constructor and its recurring scroll-timer logic reach a context without being a widget themselves.
- **Localization:** `easy_localization` + a custom `Localize()`/`LocaleKeys` wrapper for translated strings (EN/AR), used throughout the clinical screens.

## 3. Main Modules & Responsibilities

All paths are relative to `lib/GUI/screens/clinicalReservation/` unless noted.

| Area | File(s) | Responsibility |
|---|---|---|
| Dashboard hub | `Dashboard/dashboard_clinic_screen.dart` | Grid of 18 department "cards" (Rays, Analysis Lab, Pharmacy, Outpatient Clinics, Emergency, Hotel Rooms, Physiotherapy, POS/Bazaar, Accounts, Operations, Internal, Patient Affairs, Purchasing, Warehouses, HR, Contracting & PR, Data Analysis, History Patient). Purely navigational chrome today — see `FEATURES.md` for stub status. |
| Doctor schedule board | `doctor_schedule.dart` | Main weekly/day grid: rooms as rows, time-of-day as columns, built from `ClinicalProvider.getDoctorScheduleByRoomHandler`. Entry point for adding a schedule. |
| Add/configure doctor schedule | `add_doctor_schedule.dart` | Dialog form: pick doctor, room, specialty, percentage type, weekday, date range, hours, prices, capacity/hold quantity. |
| Add doctor | `add_doctor_dialog.dart` | Dialog form to create a new doctor user (`ClinicalProvider.addDoctorUser`, which also touches `SalesForceClientsProvider` — cross-provider dependency). |
| Add doctor specialty | `add_doctor_speciality_dialog.dart` | Dialog form to add a specialty/team (`ClinicalProvider.addDoctorTeamId`), also touches `FiltersProvider` and `SalesForceClientsProvider`. |
| Patient registration | `add_client_patient_info.dart` | Dialog form to register a patient (name, mobile, nationality, DOB, etc.) before booking. |
| Move whole schedule | `move_doctor_schedule.dart` | Move all reservations under one doctor's schedule to another doctor (`moveReservationsToAnotherDoctor`). |
| Move selected reservations | `move_reservation_from_schedule.dart` | Move a hand-picked subset of reservations to a different schedule slot, with serial re-numbering that avoids collisions (`adjustAndConvertSerials`). |
| Rooms | `rooms/add_room_popup.dart` | Single dialog that both **adds** and **edits** a room (name + active flag). `rooms/edit_room_popup.dart` exists but is **557 lines, 100% commented out** — dead/legacy code, superseded by `add_room_popup.dart`. |
| Reservation booking flow | `schedule_reservation_to_people/` (`main_reservation.dart`, `view_reservation.dart`, `slots_to_add_reservation.dart`, `add_reservation.dart`, `addons_pos_card.dart`) | Multi-step flow: pick specialty → pick doctor/day → pick a free slot/serial → fill reservation + payment. See `USER_FLOWS.md`. |
| Daily treasury | `daily_treasury/` (`open_daily_treasury_popup.dart`, `daily_treasury_closing_popup.dart`, `daily_treasury_edit_closing_popup.dart`, `edit_daily_treasury_difference_popup.dart`, `daily_treasury_history_for_clinical.dart`, `daily_treasury_history_for_pos.dart`, `add_treasury.dart`) | Open/close a cash register per POS/day, view history, correct differences. |
| Daily calendar view | `daily_calendar/` (`daily_calendar.dart`, `daily_calendar_schedule_card.dart`, `daily_calendar_side_header_card.dart`) | Alternate calendar-style rendering of the same schedule data used by `doctor_schedule.dart`. |
| External weekly schedule board | `external_ticket_schedule_table_for_client.dart` | Read-only weekly (Sun–Sat) grid of all doctors/specialties, for client-facing lookup (`ClinicalProvider.getScheduleTableByWeek`). |
| Reservation ticket reports (list) | `clinicalReports/external_ticket_orders.dart` | List/report screen for clinic "sales offers" (tickets). **Does not use `ClinicalProvider`** — uses `InternalTicketProvider`/`FiltersProvider`/etc. and reuses `internalTicket/internal_ticket_orders/internal_ticket_info.dart` from the unrelated `internalTicket` module. |
| Reservation ticket dashboard (charts) | `reservation_ticket_dashboard.dart` | Thin wrapper that renders the shared `SalesOfferDashboardByType` widget (from `lib/GUI/screens/internalTicket/internal_ticket_dashboard/dashboard/sales_offer_dashboard_by_type.dart`) with `salesOfferType: "ExtClinics"`. Backed entirely by `InternalTicketProvider`, not `ClinicalProvider`. |
| Misc widget | `widgets/more_option_dropdown.dart` | Small shared dropdown used within the module's screens. |

### State/data layer

| File | Responsibility |
|---|---|
| `lib/Providers/clinical_provider.dart` (~2,200 lines) | Central `ChangeNotifier` for almost everything above *except* the two InternalTicket-backed screens: rooms, doctor schedules, reservations, serial/queue logic, specialties/percentage-types/weekdays/nationality/POS dropdown lists, daily treasury balances. **Also used outside this module** — see §5. |
| `lib/Providers/internal_ticket_provider.dart` | Shared with the `internalTicket` module; the clinic reporting/dashboard screens call its `getMedicalDashboardHeader`, `getTopDoctor`, `getMedicalByCategories`, `getInternalTicketsByTeams`, `getInternalTicketsByItemCategories` methods with `offerType = "ExtClinics"`. |
| `lib/DataAccessLayer/model/doctor_schedule/*.dart` | All typed response/request models for the clinic domain (see `DATA_MODELS.md`). |

## 4. Technologies & Dependencies

Directly imported by files under `clinicalReservation/` or by `clinical_provider.dart` (confirmed via `grep` of import statements — this is a filtered subset of the app's much larger `pubspec.yaml`, which also pulls in dozens of packages unrelated to this module such as Google Maps, barcode scanning, PDF/printing, video, etc.):

| Package | Version (from `pubspec.yaml`) | Used for |
|---|---|---|
| `flutter` (sdk) | — | UI framework |
| `provider` | `^6.1.5+1` | State management (`ChangeNotifier` + `Consumer`/`Consumer2`/`Consumer3`/`Consumer6`) |
| `http` | `^1.6.0` (overridden to `^0.13.6` app-wide via `dependency_overrides`) | Underlying HTTP client inside `HttpHelper` |
| `intl` | `^0.20.3` (overridden to `^0.18.1` app-wide) | Date/time formatting (`DateFormat`) used extensively for schedules, serials, treasury dates |
| `easy_localization` | `^3.0.8` | i18n (EN/AR) via the app's own `Localize()`/`LocaleKeys` wrapper |
| `country_code_picker` | `^3.4.1` | Mobile-number country code picker in patient/doctor registration dialogs |
| `pdf` | `^3.13.0` | PDF export (seen imported in `clinicalReports/external_ticket_orders.dart` via the shared internal-ticket report flow) |
| `get_it` | `^9.2.1` | Service locator for `NavigationService` (app-wide, not clinic-specific) |

UNCONFIRMED: whether any clinical screen directly uses `syncfusion_flutter_*`, `month_picker_dialog`, or other date/calendar packages listed in `pubspec.yaml` — none were found imported inside `clinicalReservation/` or `clinical_provider.dart` by this pass; the calendar/day-picker UI appears to be hand-rolled (`daily_calendar/*`, `WeeklyDate` widget).

## 5. Cross-Module & Shared Dependencies (Extraction Risk)

These are the concrete reasons this module **cannot be mechanically copy-pasted** into a standalone project without either (a) bringing a chunk of the host app with it, or (b) reimplementing some pieces:

1. **`ClinicalProvider` is used outside `clinicalReservation/`.** Confirmed: `lib/GUI/screens/superPark/park_schedule.dart` (a different module, "Park" ticketing) also reads/writes `ClinicalProvider` (e.g. `cp.addParkReservation`, which lives inside `clinical_provider.dart`). Extracting `ClinicalProvider` verbatim would need to either keep that coupling or split the provider.
2. **Two clinical-looking screens are not `ClinicalProvider`-based at all** and are fully built on `InternalTicketProvider` + shared widgets from `lib/GUI/screens/internalTicket/`:
   - `reservation_ticket_dashboard.dart` → `SalesOfferDashboardByType` (shared widget, parameterized by `offerType`).
   - `clinicalReports/external_ticket_orders.dart` → reuses `internalTicket/internal_ticket_orders/internal_ticket_info.dart` and `InternalTicketProvider`.
   These two screens are reporting/analytics views over "sales offers" of type `ExtClinics`, which is the same underlying "sales offer" concept used by the `internalTicket` module (just a different `offerType` string). Extracting them means either depending on `InternalTicketProvider` (and therefore a large chunk of the internal-ticket module) or rebuilding equivalent reporting against whatever new backend the standalone project uses.
3. **App-wide bootstrapping dependencies**: `get_public_data.dart`, `UserProvider`, `SharedPreferences`-stored auth token/company name, and the `HttpHelper`/`EndPointsConst`/`ApiUrl` networking layer are all shared across the entire ERP, not clinic-specific. A standalone extraction needs its own auth/session bootstrap, or to keep talking to the same backend with the same token scheme.
4. **Shared generic UI widgets**: every clinical screen imports common widgets from `lib/GUI/widgets/`, `lib/GUI/app_bar/`, `lib/GUI/drawer/` (app shell, buttons, text fields, tooltips, table cells, dropdowns). These are the current "design system" and would need to be copied or rebuilt for the new UI/UX.
5. **Doctor creation touches `SalesForceClientsProvider`** (`add_doctor_dialog.dart`, `add_doctor_speciality_dialog.dart`) — another non-clinical provider.

## 6. Confirmed vs. Unconfirmed

- Confirmed by direct code reading: provider registration, routing table entries, the `ClinicalProvider` usage in `superPark`, the dead `edit_room_popup.dart`, the `InternalTicketProvider`-backed reporting screens, the HTTP auth header behavior.
- UNCONFIRMED: the actual backend implementation (this is a Flutter client only; no server code was available to inspect) — all business rules in `BUSINESS_LOGIC.md` are inferred from client-side request/response shapes and client-side validation only, not from server source.
- UNCONFIRMED: whether `testcoreapi.garassolutions.com` is the only environment this module ever talks to in production, or just the currently-configured one (the commented-out alternates in `api_url.dart` suggest per-deployment configuration, swapped manually in source rather than via build flavors/env files).
