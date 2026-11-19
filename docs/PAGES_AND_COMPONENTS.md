# Pages and Components — Clinical Reservation Module

> Source app: Garas ERP (Flutter/Dart, web target). This document maps every screen ("page" in Flutter is a routed/pushed widget), dialog, and shared widget that makes up the clinical reservation module, plus every outside dependency it pulls in. Framework note: this is **not** a React app — there is no component tree in the React sense; the closest equivalents are named routes (`route_names.dart` + `router.dart`), full-screen `Widget` classes, and `Dialog`/`SimpleDialog` widgets opened with `showDialog()`.
>
> Confirmed by reading source only. Anything not directly observed is marked **UNCONFIRMED**.

## 1. Registered routes

Found in `lib/navigationHelper/routing/route_names.dart` and matched to a widget in `lib/navigationHelper/routing/router.dart` (switch statement, each case calls `_getPageRoute(<Widget>(), settings)`):

| Route constant | Path string | Widget | Source file |
|---|---|---|---|
| `doctorScheduleRoute` | `/doctorSchedule` | `DoctorScheduleScreen` | `lib/GUI/screens/clinicalReservation/doctor_schedule.dart` |
| `mainReservationRoute` | `/mainReservation` | `MainReservation` | `lib/GUI/screens/clinicalReservation/schedule_reservation_to_people/main_reservation.dart` |
| `reservationTicketDashboardRoute` | `/reservationTicketDashboard` | `ReservationTicketDashboard` | `lib/GUI/screens/clinicalReservation/reservation_ticket_dashboard.dart` |
| `clinicalReservationReportsRoute` | `/reservationTicketReports` | `ExternalTicketsOrdersWeb` | `lib/GUI/screens/clinicalReservation/clinicalReports/external_ticket_orders.dart` |
| `parkScheduleRoute` | `/parkSchedule` | `ParkSchedule` | `lib/GUI/screens/superPark/park_schedule.dart` — **note: physically lives in the `superPark` module, not `clinicalReservation`, but is wired to `ClinicalProvider` (see §4).** |
| `externalTicketScheduleTableRoute` | `/externalTicketScheduleTable` | `ExternalTicketsForClients` | `lib/GUI/screens/clinicalReservation/external_ticket_schedule_table_for_client.dart` |
| `dashboardClinicRoute` | `/DashboardClinic` | `DashboardClinicScreen` | `lib/GUI/screens/clinicalReservation/Dashboard/dashboard_clinic_screen.dart` |

Every other screen/dialog in the module (add/edit forms, move dialogs, treasury popups, the booking sub-flow) is **not** a named route — it is opened in-place with Flutter's `showDialog()` (modal dialog over the current route) or embedded directly as a child widget of one of the 7 routed screens above. There is no "page" for them in the router; extraction must preserve this dialog-based navigation model or deliberately convert it to routes.

## 2. Full file inventory (29 files)

All paths relative to `lib/GUI/screens/clinicalReservation/` unless noted.

| File | Class | Widget type | Role |
|---|---|---|---|
| `doctor_schedule.dart` | `DoctorScheduleScreen` | Stateful | **Main schedule grid.** Rooms × time-of-day grid for a single day. Routed (`/doctorSchedule`). |
| `Dashboard/dashboard_clinic_screen.dart` | `DashboardClinicScreen` | Stateful | Static navigation hub of 18 department cards (Rays, Lab, Pharmacy, Outpatient, Emergency, Hotel Rooms, Physiotherapy, POS/Bazaar, Accounts, Operations, Internal, Patient Affairs, Purchasing, Warehouses, HR, Contracting & PR, Data Analysis, History). Routed (`/DashboardClinic`). No data binding beyond the `ClinicalProvider` Consumer wrapper — card bodies were empty `Column(children: [])` placeholders as of this analysis (UNCONFIRMED whether intentional or unfinished). |
| `reservation_ticket_dashboard.dart` | `ReservationTicketDashboard` | Stateful | Thin wrapper screen. Routed (`/reservationTicketDashboard`). Renders a title + the **shared** `SalesOfferDashboardByType` widget — see §4, cross-module risk #1. |
| `external_ticket_schedule_table_for_client.dart` | `ExternalTicketsForClients` | Stateful | Read-only weekly (Sun–Sat) availability table of every doctor/specialty, used by other modules (e.g. hotel/transportation client-facing booking) to check clinic availability. Routed. |
| `move_doctor_schedule.dart` | `MoveDoctorSchedule` | Stateful | Dialog. Moves an entire recurring doctor-schedule slot to another doctor. |
| `move_reservation_from_schedule.dart` | `MoveReservationFromSchedule` | Stateful | Dialog. Moves selected individual reservations to a different schedule slot. |
| `add_client_patient_info.dart` | `AddClientPatientInfo` | Stateful | Dialog/form. Registers a new patient. |
| `add_doctor_dialog.dart` | `AddDoctorDialog` | Stateful | Dialog. Create-doctor form (used standalone — see also §4 for the internalTicket-module combined version). |
| `add_doctor_schedule.dart` | `AddDoctorSchedule` | Stateful | Dialog. Add **or** edit one recurring doctor-schedule slot (doctor, room, specialty, weekday, time range, prices, capacity). Same widget serves add and edit depending on whether `scheduleDate`/`roomId` are populated. |
| `add_doctor_speciality_dialog.dart` | `AddDoctorSpecialityDialog` | Stateful | Dialog. Create a new specialty. |
| `medical_daily_treasury_balance.dart` | `MedicalDailyTreasuryBalance` | Stateful | UNCONFIRMED exact usage site in this pass — treasury-balance display widget, consumes `ClinicalProvider` per file name; not reached via the showDialog/route traces performed. |
| `clinicalReports/external_ticket_orders.dart` | `ExternalTicketsOrdersWeb` | Stateful | Report/orders listing screen, routed. Uses `InternalTicketProvider`, **not** `ClinicalProvider` at all (grep found zero `ClinicalProvider` references) — functionally this belongs to the shared ticket-reporting system, not clinical-specific data. Flagged as cross-module in §4. |
| `daily_calendar/daily_calendar.dart` | `DailyCalendar` | Stateful | Calendar-style rendering of the same schedule data as the main grid; per-cell "more options" popup menu (Move / Edit / Move Reservation). |
| `daily_calendar/daily_calendar_schedule_card.dart` | `DailyCalendarScheduleCard` | Stateless | Presentational card for one schedule entry inside `DailyCalendar`. |
| `daily_calendar/daily_calendar_side_header_card.dart` | `DailyCalendarSideHeaderCard` | Stateless | Presentational side header (room/doctor label column) for `DailyCalendar`. |
| `daily_treasury/add_treasury.dart` | `AddTreasury` | Stateful | Dialog, treasury entry. |
| `daily_treasury/open_daily_treasury_popup.dart` | `OpeningDailyTreasuryPopup` | Stateful | Dialog. Forces opening a daily treasury (with opening balance) before booking/POS actions proceed. |
| `daily_treasury/daily_treasury_closing_popup.dart` | `ClosingDailyTreasuryPopup` | Stateful | Dialog. Closes a daily treasury (closing balance), branches on medical vs POS treasury type. |
| `daily_treasury/daily_treasury_edit_closing_popup.dart` | `EditDailyTreasuryClosingPopup` | Stateful | Dialog. Edits an already-closed treasury's closing balance. |
| `daily_treasury/edit_daily_treasury_difference_popup.dart` | `EditDailyTreasuryDifferencePopup` | Stateful | Dialog. Edits the opening/closing difference. |
| `daily_treasury/daily_treasury_history_for_clinical.dart` | `DailyTreasuryHistoryForClinical` | Stateful | Screen/tab: treasury history list for the clinic itself. |
| `daily_treasury/daily_treasury_history_for_pos.dart` | `DailyTreasuryHistoryForPos` | Stateful | Screen/tab: treasury history list for a generic POS (non-clinic) terminal — same `AllMedicalDailyTreasuryBalanceModel`/`ClinicalProvider` API reused for a different POS kind. |
| `rooms/add_room_popup.dart` | `AddRoomPopup` | Stateful | Dialog. Handles **both** add and edit of a room: branches on `widget.roomId == ""`. |
| `rooms/edit_room_popup.dart` | *(none active)* | — | **Entire file body is commented out** — dead leftover code copy-pasted from an unrelated HR "Add Edit Employee" screen (`AddEditEmployee`/`SystemAdminProvider`). No active class. Confirms room editing is actually done through `AddRoomPopup`, not this file. Safe to drop during extraction. |
| `schedule_reservation_to_people/main_reservation.dart` | `MainReservation` | Stateful | **Entry point of the booking flow.** Routed (`/mainReservation`). Renders `WeeklyDate`/`DailyCalendar`. Clicking a schedule slot opens `SlotsToAddReservation` as a dialog. Also opens `OpeningDailyTreasuryPopup` if no treasury is open yet. |
| `schedule_reservation_to_people/slots_to_add_reservation.dart` | `SlotsToAddReservation` | Stateful | Dialog. Shows available/booked serial slots for one schedule; embeds `ViewReservation` as a child widget. |
| `schedule_reservation_to_people/view_reservation.dart` | `ViewReservation` | Stateful | Embedded (not routed, not a dialog itself) inside `SlotsToAddReservation`. Opens `AddReservation` as a dialog to create a new booking, and a `WarningDialog` (shared widget) for destructive confirmations. |
| `schedule_reservation_to_people/add_reservation.dart` | `AddReservation` | Stateful | Dialog. The actual booking form: patient, payment method, items/addons, serial assignment. Largest file in the module (1,400+ lines). |
| `schedule_reservation_to_people/addons_pos_card.dart` | `AddonsPosCard` | Stateful | Embedded widget inside `AddReservation` for selecting POS/inventory addon items; pulls in `InventoryAndStoresProvider`, `DashboardProvider`, `PosProvider` — i.e. three more cross-module providers (see §4). |
| `widgets/more_option_dropdown.dart` | `MoreOptionDropDown` | Stateful | Fully generic, provider-free `PopupMenuButton` wrapper. Reusable without changes anywhere. |

## 3. Component hierarchy — the two main flows

### 3.1 Daily schedule grid (`/doctorSchedule`)

```
DoctorScheduleScreen (routed)
├─ MyAppBarWeb                      (shared, lib/GUI/app_bar/)
├─ MyDrawer                         (shared, lib/GUI/drawer/)
├─ WeeklyDate                       (shared location: lib/GUI/widgets/weekly_date.dart,
│                                    but reads/writes ClinicalProvider directly — see §4)
│    renders cp.scheduleData as a rooms × time grid
├─ "Schedule" button → showDialog → AddDoctorSchedule   (add new recurring slot)
└─ "Add Room" button → showDialog → AddRoomPopup        (add new room)
```

### 3.2 Booking lifecycle (`/mainReservation`)

```
MainReservation (routed)
├─ if no open treasury today → showDialog → OpeningDailyTreasuryPopup (blocks booking)
├─ WeeklyDate / DailyCalendar        (same shared grid widget as doctor_schedule.dart)
│    DailyCalendar's per-cell "⋯" menu → showDialog → MoveDoctorSchedule
│                                      → showDialog → AddDoctorSchedule (edit mode)
│                                      → showDialog → MoveReservationFromSchedule
└─ tap a schedule slot → showDialog → SlotsToAddReservation
     └─ ViewReservation (embedded child, not a separate route/dialog)
          ├─ showDialog → AddReservation        (create a new booking)
          │     └─ AddonsPosCard (embedded)      — pulls InventoryAndStoresProvider,
          │                                        DashboardProvider, PosProvider
          └─ showDialog → WarningDialog (shared) (confirm destructive actions)
```

`AddReservation` itself, before submitting, may need `getListOfSerialReserved`/serial-number logic from `ClinicalProvider` (see `BUSINESS_LOGIC.md`/`API_DOCUMENTATION.md` for the rules — out of scope for this file).

## 4. Shared / cross-module dependencies (extraction risk list)

These are the dependencies a standalone extraction must either (a) copy out alongside the module, or (b) keep as an external shared package/service. Ordered roughly by risk.

1. **`ReservationTicketDashboard` reuses a widget that belongs to a different module.** It renders `SalesOfferDashboardByType` from `lib/GUI/screens/internalTicket/internal_ticket_dashboard/dashboard/sales_offer_dashboard_by_type.dart`, passing `salesOfferType: OffersType().extClinics`. That widget is driven entirely by `InternalTicketProvider` (not `ClinicalProvider`), and the same widget/provider pair is reused by the **internalTicket** module with a different `salesOfferType`. Extracting the clinical module means either (a) taking a filtered copy of `InternalTicketProvider` + this widget, or (b) rebuilding this dashboard from scratch against a new clinic-specific reporting API. **High risk** — this is the deepest entanglement found.
2. **`AddDoctorSchedule` (clinical module) opens a dialog that physically lives in the internalTicket module and that dialog itself depends on `ClinicalProvider`.** `add_doctor_schedule.dart` calls `showDialog(... AddDoctorWithSpecialityDialog())`, whose class is defined in `lib/GUI/screens/internalTicket/internal_ticket_create/add_doctor_with_speciality_dialog.dart` and which itself consumes `ClinicalProvider` + `SalesForceClientsProvider` + `FiltersProvider`. This is bidirectional coupling: internalTicket-folder code depends on the clinical provider, and clinical-folder code depends on an internalTicket-folder widget. **High risk.**
3. **`park_schedule.dart` (superPark module) is built entirely on `ClinicalProvider`.** `lib/GUI/screens/superPark/park_schedule.dart` imports and consumes `ClinicalProvider` directly (including a dedicated `addParkReservation()` method defined inside `ClinicalProvider`). Extracting `ClinicalProvider` would break the superPark module's reservation screen unless that logic is duplicated or the park module is updated to call a new API. **High risk.**
4. **`clinicalReports/external_ticket_orders.dart` (routed as `/reservationTicketReports`) uses zero `ClinicalProvider` calls** — it's entirely `InternalTicketProvider`-driven, i.e. it is not really "clinical module" code at all despite its folder location. Treat it as shared-reporting UI, not clinical business logic.
5. **`WeeklyDate`** (`lib/GUI/widgets/weekly_date.dart`) is physically filed under the app-wide shared widgets directory but is tightly coupled to `ClinicalProvider` — it is, in practice, clinical-module-only code mis-filed in a shared location. Must move with the module.
6. **`AddonsPosCard`** pulls in three more cross-cutting providers: `InventoryAndStoresProvider`, `DashboardProvider`, `PosProvider`. The booking flow cannot add inventory add-ons to a reservation without these.
7. **General shared UI widgets** used throughout (not clinical-specific, lower risk — either vendor them in or keep as a design-system package): `MyAppBarWeb` (`lib/GUI/app_bar/app_bar_web.dart`), `MyDrawer` (`lib/GUI/drawer/drawer.dart`), `CustomTextField`, `CustomTextFieldRawKeyboardListener`, `CustomScrollable`, `CustomToolTip`, table/header cell widgets (`table_header_cell.dart`, `table_item_cell.dart`), various `dropdown_widgets/*`, `WarningDialog`, back/submit/cancel button helpers, `NoDataWidgetWeb`, date/time pickers (`date_time_picker.dart`).
8. **Other providers also consumed inside the module's screens** (confirmed via `Provider.of`/`Consumer` grep): `UserProvider` (role/company checks), `DialogsProvider` and `FiltersProvider` (generic dropdown/filter UI plumbing used app-wide), `SalesForceClientsProvider` (client/patient lookups shared with sales), `InventoryAndStoresProvider`, `DashboardProvider`, `PosProvider`. None of these are clinical-only; all are app-wide singletons provided at the root of the widget tree (UNCONFIRMED exact provider-tree wiring — not traced in this pass, see `main.dart`/app root).
9. **`add_doctor_schedule.dart` also opens `AddEditBranchWeb`** (`lib/GUI/screens/systemAdmin/branches/add_edit_branch_web.dart`) to let the user add a company branch inline — another systemAdmin-module dependency, lower risk (branches are a generic company-wide concept, not clinical-specific behavior).

## 5. Dead / unused code found

- `rooms/edit_room_popup.dart` — entire file commented out, leftover from an unrelated HR screen. Not referenced anywhere; safe to exclude from extraction.

## 6. Open questions / UNCONFIRMED items

- `medical_daily_treasury_balance.dart` (`MedicalDailyTreasuryBalance` widget) — could not confirm which screen instantiates it in this pass; needs a dedicated usage search before extraction.
- Exact provider-tree wiring (where `ClinicalProvider`, `InternalTicketProvider`, etc. are registered — almost certainly a single app-root `MultiProvider`, not traced here) — relevant for `PROJECT_OVERVIEW.md`/`DATA_MODELS.md` authors.
- Whether `DashboardClinicScreen`'s 18 empty department cards are an unfinished feature or intentional placeholders is not determinable from code alone.
