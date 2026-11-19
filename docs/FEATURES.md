# Features Inventory — Clinical Reservation Module

> Status legend: **Implemented** (full CRUD/flow wired to real backend calls) · **Partial** (UI exists but some branch is incomplete/commented) · **Stub** (navigation/UI only, no data or backend call behind it).

## 1. Dashboard navigation hub — **Stub**

- **Screen:** `Dashboard/dashboard_clinic_screen.dart`
- **Description:** A grid of 18 cards (Rays, Analysis Lab, Pharmacy, Outpatient Clinics, Emergency, Hotel Rooms, Physiotherapy, Points of Sale/Bazaar, Accounts, Operations, Internal, Patient Affairs, Purchasing, Warehouses, Human Resources, Contracting & Public Relations, Data Analysis, History Patient).
- **Confirmed implementation:** Every card's `childrenWidget` is `const Column(children: [])` — i.e. **no data, no tap/navigation handler beyond the card shell itself**, no provider calls. It reads `ClinicalProvider` via `Consumer` but never uses it in the body shown.
- **Dependencies:** none beyond the shared card widget.
- **Status: Stub — not implemented.** This is a placeholder navigation shell; none of the 18 department areas have working content wired up from this screen.

## 2. Doctor schedule board (weekly grid) — **Implemented**

- **Screens:** `doctor_schedule.dart` (+ `daily_calendar/*.dart` as an alternate view of the same data)
- **Description:** Shows rooms as rows and time-of-day as columns; each cell shows a doctor's schedule slot if one exists.
- **Provider methods:** `ClinicalProvider.getDoctorScheduleByRoomHandler`, `fillRoomScheduleHandler`, pagination via `controller1` scroll listener.
- **Dependencies:** Rooms feature (§6), Doctor Schedule creation (§3).
- **Status: Implemented**, including infinite-scroll pagination of rooms and a "scroll to current time" convenience (`scrollToCurrentTime`) that has a known pre-existing bug — see `UI_UX_AUDIT.md`.

## 3. Doctor schedule creation/configuration — **Implemented**

- **Screen:** `add_doctor_schedule.dart`
- **Description:** Dialog to create a recurring weekly schedule: doctor, room, specialty, percentage type, weekday, date range, time interval, examination/consultation prices, capacity, hold quantity.
- **Provider methods:** `ClinicalProvider.addDoctorSchedule`, `updateDoctorSchedule`, plus DDL loaders `getDoctorScheduleStatus`, `getPercentageTypeListForDoctorSchedule`, `getSpecialityListForDoctorSchedule`, `getWeekDaysListForDoctorSchedule`.
- **Dependencies:** Doctors must exist (§4), Rooms must exist (§6), Specialties/Percentage types/Weekdays DDLs.
- **Status: Implemented.**

## 4. Doctor management — **Partial**

- **Screen:** `add_doctor_dialog.dart`
- **Description:** Create a new doctor user (name EN/AR, email, mobile, gender, DOB, nationality, branch/department/team/job title, password).
- **Provider methods:** `ClinicalProvider.addDoctorUser` (multipart POST), `resetAddDoctorForm`.
- **Dependencies:** `SalesForceClientsProvider` (cross-provider — UNCONFIRMED exact reason for this coupling from client code alone; likely shared "create user" plumbing).
- **Status: Implemented** for creation. UNCONFIRMED whether doctor *editing* exists anywhere in this module — no `editDoctorUser`-style method was found in `clinical_provider.dart`.

## 5. Specialty / doctor-team management — **Implemented**

- **Screen:** `add_doctor_speciality_dialog.dart`
- **Provider methods:** `ClinicalProvider.addDoctorTeamId`.
- **Dependencies:** `FiltersProvider`, `SalesForceClientsProvider`.
- **Status: Implemented** (create only; no edit/delete method found for specialties).

## 6. Room management — **Implemented** (with dead legacy code)

- **Screen:** `rooms/add_room_popup.dart` — handles **both** add and edit (name + active flag) via `ClinicalProvider.addRoom` / `ClinicalProvider.editRoom`.
- **Dead code:** `rooms/edit_room_popup.dart` is 557 lines, **100% commented out**. Not reachable from any live code path (no references found). Should be treated as deleted/ignored during extraction.
- **Status: Implemented** via `add_room_popup.dart`.

## 7. Patient (client) registration — **Implemented**

- **Screen:** `add_client_patient_info.dart`
- **Provider methods:** `ClinicalProvider.addClientPatientInfo`.
- **Fields:** client name, sales person, email, mobile, identity number, nationality, gender, birth date.
- **Dependencies:** Nationality DDL (`getNationalityId`).
- **Status: Implemented.**

## 8. Reservation booking flow — **Implemented**

- **Screens:** `schedule_reservation_to_people/main_reservation.dart` → `view_reservation.dart` → `slots_to_add_reservation.dart` → `add_reservation.dart` (+ `addons_pos_card.dart` for add-on items).
- **Description:** Multi-step: pick specialty → pick doctor & day → see available slots/serials → fill reservation (patient, payment method, cash/visa amount, optional inventory add-ons) and submit.
- **Provider methods:** `getSpecialityListForDoctorSchedule`, `getDoctorScheduleByDoctorName`, `getMedicalReservationList`, `getDatesForWeekdays`, `getListOfSerialReserved`/`getNewSerialToReservation` (next-free-serial calculation), `addMedicalReservation`, `addNumberOfPayment`/`calPayment`.
- **Dependencies:** Doctor schedule must exist; **an open daily treasury is required** — `main_reservation.dart` explicitly checks `cp.allMedicalDailyTreasuryBalance.dailyTreasury.isEmpty` and forces opening a treasury before allowing booking (see `BUSINESS_LOGIC.md`).
- **Status: Implemented.**

## 9. Reservation movement — **Implemented**, two variants

- **Whole-schedule move:** `move_doctor_schedule.dart` → `ClinicalProvider.moveReservationsToAnotherDoctor`. Moves every reservation under one doctor's schedule to another doctor.
- **Selected-reservations move:** `move_reservation_from_schedule.dart` → `ClinicalProvider.moveReservationsToScheduleDoctor` / `moveReservationsToAnotherDoctor`, with serial re-numbering via `adjustAndConvertSerials` to avoid collisions with serials already reserved in the destination schedule (`getListOfSerialReserved`).
- **Status: Implemented.**

## 10. Daily treasury (cash register) — **Implemented**

- **Screens:** `daily_treasury/open_daily_treasury_popup.dart`, `daily_treasury_closing_popup.dart`, `daily_treasury_edit_closing_popup.dart`, `edit_daily_treasury_difference_popup.dart`, `daily_treasury_history_for_clinical.dart`, `daily_treasury_history_for_pos.dart`, `add_treasury.dart`.
- **Description:** Open a treasury with an opening balance per POS; close it with a closing balance (difference computed); view/edit history; edit a recorded difference after the fact.
- **Provider methods:** `getAllMedicalDailyTreasuryBalance` / `getAllDailyTreasuryBalanceForPOS` (list + pagination), `getLastMedicalDailyTreasuryBalance` / `getLastMedicalDailyTreasuryBalanceForPOS` (most recent single record), `addMedicalOpenBalance` / `openTreasureBalanceForPOS`, `addMedicalClosingBalance` / `closeTreasureBalanceForPOS`, `editDifference`.
- **Dependencies:** POS numbers DDL (`getPOSNumber`/`addPosNumber`).
- **Status: Implemented.** There are two parallel code paths — "medical" (clinic-specific treasury) and "POS" (general point-of-sale treasury) — that otherwise mirror each other; see `BUSINESS_LOGIC.md` for the distinction.

## 11. External weekly schedule board (client-facing) — **Implemented**

- **Screen:** `external_ticket_schedule_table_for_client.dart`
- **Description:** Read-only Sun–Sat weekly grid of every doctor/specialty's availability, used (per naming) for an external-facing lookup, e.g. by another module/client booking flow.
- **Provider methods:** `ClinicalProvider.getScheduleTableByWeek`.
- **Status: Implemented.**

## 12. Clinic ticket reporting (list) — **Implemented, but NOT via `ClinicalProvider`**

- **Screen:** `clinicalReports/external_ticket_orders.dart`
- **Description:** List/search/report view of clinic "sales offers" (tickets), with Excel/PDF export.
- **Provider methods:** Uses `InternalTicketProvider` + `FiltersProvider` + `UserProvider`; reuses `internalTicket/internal_ticket_orders/internal_ticket_info.dart` for ticket detail viewing.
- **Status: Implemented**, but architecturally this is the `internalTicket` module's own list screen, parameterized/filtered for clinic ("ExtClinics") offers rather than a clinic-owned feature. Flag for extraction planning.

## 13. Clinic ticket reporting dashboard (charts/KPIs) — **Implemented, but NOT via `ClinicalProvider`**

- **Screen:** `reservation_ticket_dashboard.dart`
- **Description:** KPI header (day/month/year/custom-duration ticket counts & sums), a department/category breakdown list, a doctors-in-department table, and a "Top Doctors" table, all filterable and exportable (Excel/PDF).
- **Provider methods:** `InternalTicketProvider.getMedicalDashboardHeader`, `getTopDoctor`, `getMedicalByCategories` / `getInternalTicketsByTeams` / `getInternalTicketsByItemCategories` (three alternate groupings: categories / doctor specialty / diagnosis), all called with `offerType = "ExtClinics"`.
- **Status: Implemented**, same architectural caveat as §12 — this is the shared `SalesOfferDashboardByType` widget from the `internalTicket` module, not clinic-owned code.

## 14. Misc / supporting

- **`widgets/more_option_dropdown.dart`** — shared "more options" dropdown used by one or more of the above screens. UNCONFIRMED exact call sites without a deeper grep of every screen's dropdown usages; treat as a small shared UI atom.
- **Localization** — every screen uses EN/AR strings via `Localize()`/`LocaleKeys`; no clinic-specific localization logic beyond string lookup.

## Summary table

| # | Feature | Status |
|---|---|---|
| 1 | Dashboard navigation hub | Stub |
| 2 | Doctor schedule board | Implemented |
| 3 | Doctor schedule creation | Implemented |
| 4 | Doctor management | Partial (create only) |
| 5 | Specialty/team management | Implemented (create only) |
| 6 | Room management | Implemented (dead legacy file ignored) |
| 7 | Patient registration | Implemented |
| 8 | Reservation booking | Implemented |
| 9 | Reservation movement | Implemented |
| 10 | Daily treasury | Implemented |
| 11 | External weekly schedule board | Implemented |
| 12 | Clinic ticket reporting (list) | Implemented (shared code) |
| 13 | Clinic ticket reporting (dashboard) | Implemented (shared code) |
