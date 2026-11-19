# User Flows — Clinic Reservation Module

Source app: Garas ERP (Flutter/Dart, web target). Module root: `lib/GUI/screens/clinicalReservation/`. All flows are driven by `ClinicalProvider` (`lib/Providers/clinical_provider.dart`) unless noted. Screens are dialogs (`showDialog`) layered on top of the main `DoctorScheduleScreen` / `MainReservation` screens, not separate routed pages, except where noted.

Legend: **Provider call(s)** = the `ClinicalProvider`/other-provider method(s) invoked. **Pre-condition** = state that must already be true. UNCONFIRMED = not verifiable from the Flutter source alone (likely enforced server-side).

---

## 1. Create a Doctor Schedule (room + doctor + specialty + times + capacity + dates)

Screen: `AddDoctorSchedule` (`add_doctor_schedule.dart`), opened from `DoctorScheduleScreen` ("+ Schedule" button) or from a `DailyCalendarScheduleCard`'s "Edit" popup menu item (edit mode, see flow 2).

1. User opens the "Doctor Schedule" screen (`doctor_schedule.dart`), which loads all rooms + their existing schedules for the selected day (`getDoctorScheduleByRoomHandler`).
2. User clicks **+ Schedule**. The `AddDoctorSchedule` dialog opens with an empty `ScheduleByRoomOrDoctor` (all fields `""`).
3. Defaults are set: `intervalFrom = "12:00 AM"`, `intervalTo = "11:59 PM"`, `fromDate = today`, `toDate = today + 365 days`.
4. User fills in, in order:
   - Percentage Type (dropdown: `DoctorSchedulePercentageTypeDropdownWeb`)
   - Doctor name (dropdown: `WorkerNameDialog`) — only editable when creating (not when editing an existing schedule, i.e. `scheduleDate.id` is empty)
   - (optional) "+" button opens `AddDoctorWithSpecialityDialog` to create a new doctor inline
   - Specialty (dropdown: `DoctorScheduleSpecialityDropdownWeb`, filtered by the chosen doctor's id) — disabled until a doctor is picked; shows a snackbar "select a doctor" if the user tries to open it first
   - Status (dropdown: `DoctorScheduleStatusDropdownWeb`)
   - Room (dropdown: `DoctorScheduleRoomsWidgetDropdownWeb`)
   - Weekday (dropdown: `DoctorScheduleWeekdaysListDropdownWeb`) — a single weekday, not a multi-select
   - Hold Quantity (free text, digits)
   - Branch (dropdown: `BranchWidgetDropDownWeb`, "+" opens `AddEditBranchWeb` to add a branch inline)
   - Capacity, Examination Price, Consultation Price (free text, digits)
   - From date / From time, To date / To time (date & time pickers; from/to date can also be nudged ±1 day with arrow buttons)
5. User clicks **Add**. **Provider call:** `cp.addDoctorSchedule(...)` → `POST EndPointsConst().addDoctorSchedule`. Times are converted from `hh:mm a` (UI) to `HH:mm:ss` (API) before sending.
6. On success, the room/schedule grid is refreshed (`cp.getDoctorScheduleByRoomHandler`) and the dialog closes.
7. No client-side required-field validation is visible — the Add button calls the API with whatever is currently in the controllers (UNCONFIRMED whether the backend validates/rejects incomplete data).

**Pre-condition:** none enforced client-side beyond having opened the dialog.

---

## 2. Edit an existing Doctor Schedule

Screen: same `AddDoctorSchedule` dialog, opened via the **Edit** item in a schedule card's popup menu (`daily_calendar.dart`), passing the existing `ScheduleByRoomOrDoctor`.

1. Dialog opens pre-filled via `cp.updateControllersForScheduleWithID(...)` (doctor, room, specialty, capacity, prices, times, dates, weekday, percentage type, status, hold quantity).
2. Doctor name field becomes non-interactive (doctor cannot be changed once the schedule exists — `widget.scheduleDate.id.isEmpty` guards the doctor/specialty dropdowns).
3. User edits capacity / prices / status / room / weekday / hold quantity / interval / end date.
4. User clicks **Update**. **Provider call:** `cp.updateDoctorSchedule(...)` → `POST EndPointsConst().editDoctorSchedule`. Only `endDate` is sent from the date range (no `startDate` field in this call — UNCONFIRMED whether start date is editable at all once created).
5. On success: grid refresh + dialog close, same as flow 1.

---

## 3. Move an entire Doctor Schedule to another doctor ("Move")

Screen: `MoveDoctorSchedule` (`move_doctor_schedule.dart`), opened via the **Move** popup menu item on a schedule card.

1. Dialog shows the current doctor's name (read-only) and a "New Doctor" picker (`WorkerNameDialog`, filtered by the schedule's specialty).
2. User picks a new doctor.
3. User clicks **Update**. **Provider call:** `cp.moveReservationsToAnotherDoctor(oldDoctorId, newDoctorId, fromDate: cp.currentDay, toDate: cp.currentDay, scheduleId)` → `POST EndPointsConst().moveReservationsToAnotherDoctor`.
   - `fromDate`/`toDate` are both hard-coded to the currently selected day in the UI, even though the API accepts a date range — the UI only ever moves a single day's worth of reservations at a time.
4. On success: room/schedule grid refresh + dialog close.

This moves the whole day's booked reservations under the *same* schedule slot to a different doctor; it does not create a new schedule. Contrast with flow 5, which moves selected individual reservations to a *different schedule* (possibly a different day/doctor/room).

---

## 4. Register a new Patient

Screen: `AddClientPatientInfo` (`add_client_patient_info.dart`), opened from the "Add New Patient" link inside `AddReservation` (flow 6), or standalone.

1. Dialog collects: Client Name, Nationality (dropdown), Gender (dropdown), Birthday (date picker), Mobile (with country-code picker, default `+20`), Email, Identity Number.
2. User clicks **Add**. **Provider call:** `cp.addClientPatientInfo(...)` → `POST EndPointsConst().addClientPatientInfo`, with `salesPersonID` = the logged-in user's id (`up.userId`).
3. No client-side required-field check is visible — relies on backend validation (UNCONFIRMED).
4. On success: the new patient's returned id is stored into `cp.selectPatientId` and its name into `cp.selectPatientController`, so the caller (e.g. `AddReservation`) immediately has the new patient selected. The room/schedule grid is also refreshed (this call exists even in this dialog, which only matters if it's opened from the main schedule screen context).

---

## 5. Book a Reservation (full lifecycle: day → doctor → slot → serial → payment)

Involves 3 screens in sequence: `MainReservation` → `SlotsToAddReservation` → `AddReservation`.

### 5a. Pick the day and doctor (`main_reservation.dart`)

1. On load, `currentDay` = today. **Provider calls:** `cp.getDoctorScheduleByDoctorName(day, specialtyID)` (lists doctors with schedules that day, grouped by doctor) and `cp.getSpecialityListForDoctorSchedule()` (for the specialty filter panel).
2. **Pre-condition / gate:** if the logged-in user's role has `up.openMyShift == true` and no treasury balance is currently open for "ExtClinics" today (`cp.allMedicalDailyTreasuryBalance.dailyTreasury.isEmpty` after calling `getAllMedicalDailyTreasuryBalance(type: "ExtClinics", isOpeningBalance: true, createdById: up.userId)`), a blocking `OpeningDailyTreasuryPopup` is shown (`barrierDismissible: false`) before the user can do anything else on this screen. See flow 7.
3. User may filter by Specialty (right-hand collapsible panel, icon-mapped by keyword match on the Arabic specialty name — see `UI_UX_AUDIT.md`) and/or search by doctor name (left search box) and/or change the day (`WeeklyDate` picker, swipe-week navigation).
4. Each change re-runs `getApi()` (re-fetches doctors for that day/specialty/search).
5. User taps a schedule card (a doctor's time slot for that day) → opens `SlotsToAddReservation`.

### 5b. Pick a serial / slot (`slots_to_add_reservation.dart`)

1. On open: `cp.selectDoctorId`/`cp.selectSpecialityId` are set from the tapped schedule; `cp.getMedicalReservationList(doctorID, specialtyID, startDate: today, endDate: today, doctorScheduleID, reservationTyps: "Consultation,Examination")` loads that schedule's existing reservations for the day.
2. A grid is rendered with `max(capacity, existing reservation count)` cells, 1 cell per serial number (cell index + 1 = serial).
   - Cells `1..holdQuantity` ("hold" slots) are rendered grey and **cannot** be tapped to start a new booking — only to view/return an existing one if occupied.
   - Cells `> holdQuantity` that are empty: tapping opens `AddReservation` with that serial pre-assigned (`numberOfSerialReserved`).
   - Cells that already have a reservation (any index): tapping opens `ViewReservation` (view/return) instead of a new booking.
3. A "Add Reservation" button at the bottom also opens `AddReservation` without a pre-chosen serial (the next free serial will be computed, see 5c step 6).
4. **Return from this screen:** on an occupied cell, a confirmation dialog can call `cp.addMedicalReservation(type: "Return", serial: '0', parentID: <original reservation id>, doctorId, doctorScheduleId, patientId, patientTypeId, reservationDate: today, paymentMethodId)` — this creates a new "Return" record linked to the original by `parentID`; it does **not** delete or mutate the original reservation.

### 5c. Fill in and submit the reservation (`add_reservation.dart`)

1. User chooses the reservation **Type**: `Examination` (first visit — hidden if this is a follow-up dialog opened with `dataOfOldReservation`), `Consultation` (a follow-up to a prior Examination), or `Addons` (extra billable items attached to a prior visit).
2. User picks the Patient (dropdown `ClientsWidgetDropDownWeb`, type filter `Individual`) or clicks "Add New Patient" → flow 4, which pre-fills the new patient.
3. User picks Patient Type (dropdown `PatientTypeDropdownWeb`).
4. **If type is Consultation or Addons:** the UI loads the patient's prior reservations for this doctor/specialty (`apiToSelectConsultation()` → `cp.getMedicalReservationList(patientID, doctorID, specialtyID, reservationTyps: Consultation→"Examination" / Addons→"Consultation,Examination")`) and the user must pick one as the parent visit (`cp.selectParentId`) — either from "another day" (a weekday-recurrence picker fed by `cp.listDoctorDayWorks`, used only when this dialog was opened with a `parentId`/`widget.parentId` context) or from the patient's existing-reservation grid. Submitting without a selected parent shows the "select old examination" error.
5. **If type is Addons:** an items picker (`AddonsPosCard` → `ListOfOfferItems`) must have at least one item selected, else "select items" error on submit.
6. **If type is Examination/Consultation (not Addons):** user picks Payment Method (dropdown). If method id `'1'`: a Visa Number field (must be non-empty to submit). If method id `'2'`: a numeric keypad (`NumbersButtonCal`) feeds a "Payed" amount, and `cp.calPayment()` computes `Remaining = payed − price`; submit requires `Remaining >= 0`.
7. User clicks **Submit**. Validation chain (all must pass, else a snackbar error is shown and nothing is submitted):
   - Payment is present (visa number, or payed-remaining ≥ 0, or type is Addons) AND patient selected AND payment method selected (or Addons) AND patient type selected AND `currentDay` is set.
   - If Consultation/Addons: a parent reservation is selected.
   - If Addons: at least one item is selected.
8. **Serial number resolution**, in priority order:
   - If a serial was already fixed by the caller (`widget.numberOfSerialReserved`, from tapping an empty slot in 5b), use it as-is.
   - Else if a specific future date/schedule was chosen via the "another day" picker (`dateDayDoctorInWeekAnotherDay`), call `cp.getListOfSerialReserved(doctorScheduleID: <that day's schedule>, dayDate: <that date>, numberOfHold: <that schedule's holdQuantity>)`.
   - Else call `cp.getListOfSerialReserved(doctorScheduleID: widget.dataOfReservation.id, dayDate: today, numberOfHold: holdQuantity)` for the current schedule/day.
   - The server returns already-reserved serials; `getNewSerialToReservation()` computes the lowest unreserved integer ≥ 1 (bounded below by 1, otherwise `max(reserved)+1` if none free below the max) and stores it in `cp.numberOfReservation`.
9. **Provider call:** `cp.addMedicalReservation(doctorId, serial, reservationDate, patientId, patientTypeId, doctorScheduleId, roomId, paymentMethodId, cardNumber, parentID, type, itemsList)` → `POST EndPointsConst().addMedicalReservation`. `Active: true` is always sent. For Addons, `serial` is forced to `'0'`.
   - `reservationDate` resolution: uses `dataOfOldReservation`'s date if present, else the "another day" selected date if this is a parent-linked (Consultation/Addons) booking, else `cp.currentDay`.
10. On success: a thermal-receipt PDF is generated client-side (`printReservation(...)`, using `pdf` package + an Arabic TTF font + the company logo fetched via `scp.getMyClientData`) and POSTed to a **local print service at `http://127.0.0.1:3000/print`** (fire-and-forget; errors are silently swallowed). The receipt shows: company name/logo, patient name, serial number (or item list + barcode for Addons), doctor name, specialty, time range, date, payment amount, and type label in Arabic (كشف/استشارة/اضافات).
11. Form resets (`cp.resetAddReservationForm()`), the doctor list is reloaded, dialog closes.

---

## 6. Move selected Reservations to a different Schedule

Screen: `MoveReservationFromSchedule` (`move_reservation_from_schedule.dart`), opened via the **Move Res** popup menu item on a schedule card.

1. On open: loads that schedule's reservations for today (`cp.getMedicalReservationList(..., reservationTyps: "Consultation,Examination", doctorScheduleID)`).
2. User multi-selects reservation cards (`cp.selectResCard` toggles `isSelected`; selected ones accumulate in `cp.selectedResList`).
3. User picks a new doctor (`WorkerNameDialog`, filtered by the same specialty) and a target date (date picker), then presses the search icon → `cp.getDoctorScheduleHandler(doctorId, dayDate)` loads that doctor's schedule(s) on that date.
4. User taps one of the resulting schedule cards → confirmation dialog ("Move Reservations" / "confirm move").
5. On confirm:
   - `cp.getListOfSerialReserved(doctorId, doctorScheduleID: <target schedule>, dayDate: <target date>, numberOfHold: <target schedule's holdQuantity>)` loads the target schedule's already-reserved serials.
   - `cp.adjustAndConvertSerials(list1: cp.selectedResList, list2: cp.getListOfSerialReservedModel.data)` computes a serial re-mapping that avoids collisions with the target's existing serials (sorts both lists, bumps any colliding serial upward until free).
   - **Provider call:** `cp.moveReservationsToScheduleDoctor(oldScheduleId, newSchedule, date, reservationsList: cp.selectedResList)` → `POST EndPointsConst().moveReservationListToAnotherSchedule`, sending each reservation's **original** `id` + **original** `serial`.
   - **Known defect:** the result of `adjustAndConvertSerials` (the collision-free re-mapped serials) is computed but never used — the move request is built from `cp.selectedResList`'s original serials, not the adjusted ones. If the target schedule already has conflicting serials, this can send duplicate serials to the backend. See `BUSINESS_LOGIC.md`.
6. On success: success snackbar, selection cleared, both dialogs pop.

---

## 7. Open a Daily Treasury balance

Screen: `OpeningDailyTreasuryPopup` (`open_daily_treasury_popup.dart`), shown automatically (blocking) when a role with `up.openMyShift` has no open treasury for today, or opened manually via the "Treasury" button (visible when `up.closeMyShift` is true) on `MainReservation`.

1. If no treasury is open (`cp.allMedicalDailyTreasuryBalance.dailyTreasury.isEmpty`): form shows POS/Treasury-Number picker (dropdown, only interactive when `type == "ExtClinics"`) + Opening Balance field.
2. Submit requires both Opening Balance and Treasury Number to be non-empty, else a snackbar error.
3. **Provider call:** `cp.addMedicalOpenBalance(posNumberId, openingBalance, type: "ExtClinics")` → `POST EndPointsConst().addMedicalOpenBalance`.
4. On success: success snackbar; the screen then also calls `cp.getAllDailyTreasuryBalanceForPOS(type: "POS", isOpeningBalance: true, createdById: up.userId)` (loads the POS-type balances list — UNCONFIRMED why a clinic open-balance success triggers a POS-type reload; possibly legacy/copy-paste from a POS screen), then closes and calls the `onChanged` callback (which typically re-runs the caller's `getData()`).
5. **Dismiss guard:** if this is the forced/blocking variant (`up.openMyShift` true and still no treasury open) and the user tries to pop it, they are redirected to the side-menu route instead of just closing (prevents working without an open treasury) — except system admins, who can simply close it.

---

## 8. Close a Daily Treasury balance

Two near-identical screens exist: `OpeningDailyTreasuryPopup` (same widget as flow 7, which switches to a "closing" form once `dailyTreasury` is non-empty) and the standalone `ClosingDailyTreasuryPopup` (`daily_treasury_closing_popup.dart`), used from treasury-history screens.

1. Form shows a single Closing Balance field.
2. Submit requires Closing Balance to be non-empty.
3. **Provider call:**
   - From `OpeningDailyTreasuryPopup`: `cp.addMedicalClosingBalance(id: <treasury record id>, closingBalance)` → `POST EndPointsConst().addMedicalClosingBalance` (clinic/"ExtClinics" treasuries only).
   - From `ClosingDailyTreasuryPopup`: branches on `widget.type` — `"POS"` → `cp.closeTreasureBalanceForPOS(id, closingBalance, clintId: "10334")` (**hard-coded client id — see `BUSINESS_LOGIC.md`**); anything else → `cp.addMedicalClosingBalance(id, closingBalance)`.
4. The **difference** (expected vs. actual closing balance) is not computed client-side anywhere visible — it is returned by the server as `differenceSum` / `DailyTreasury.difference` and simply displayed. The exact formula is UNCONFIRMED (server-side).
5. On success: success snackbar, fields cleared, the relevant treasury list is reloaded (`getAllMedicalDailyTreasuryBalance` or `getAllDailyTreasuryBalanceForPOS` depending on type), dialog closes.
6. A closed treasury's difference can later be manually overridden via `EditDailyTreasuryDifferencePopup` → `cp.editDifference(id, newDifference)` → `POST EndPointsConst().editDifferenceOrderPOS` (POS-flavored endpoint used regardless of treasury type — UNCONFIRMED if this is intentional for clinic treasuries too).

---

## 9. View Treasury history

Screens: `DailyTreasuryHistoryForClinical` and `DailyTreasuryHistoryForPos` (`daily_treasury/daily_treasury_history_for_*.dart`).

1. On load: `cp.getAllMedicalDailyTreasuryBalance(type, currentPage, numberOfItemsPerPage, ...)` (clinical) or `cp.getAllDailyTreasuryBalanceForPOS(...)` (POS), optionally filtered by date range / creator / POS number / opening-balance flag.
2. Table renders only if `cp.allMedicalDailyTreasuryBalance.result` is true **and** `dailyTreasury` is non-empty — otherwise an empty/placeholder state (exact placeholder content not reviewed in this pass).
3. Each row shows POS/treasury name, opening/closing balance, total receipts, difference, created/modified by, and dates; rows for an *open* (not yet closed) entry expose a "close" action; closed entries that are editable by role (`up.closingBalanceEditor`) expose an edit-closing-balance action.
4. Pagination uses the standard `PaginationHeader` (`currentPage`/`itemsPerPage`/`totalItems`/`totalPages`).

---

## 10. View the weekly External-Clinic ticket schedule table

Screen: `ExternalTicketsForClients` (`external_ticket_schedule_table_for_client.dart`). This is used by other modules (sales/CRM) to see clinic availability, not a clinic staff workflow per se — included here because it is clinic data.

1. On load: computes the Sun→Sat week containing "today" (or `cp.birthDate` if set), then **Provider call:** `cp.getScheduleTableByWeek(dateFrom: weekDays[0], dateTo: weekDays[6], doctorID, branchID, specialtyID)` → `GET EndPointsConst().getDoctorSchedulePerWeek`.
2. Renders one row per doctor, one column per weekday, with that doctor's schedule slot(s) for each day (if any) inside each cell.
3. Filters: doctor, specialty, branch, and date (re-running the same call with a different reference date to look at other weeks).
4. Export: Excel and PDF export buttons call `InternalTicketProvider` report-generation endpoints unrelated to this schedule call (`getMedicalOffersReportExcelHandler`/`medicalOffersReportPDFHandler`) — these export *ticket/offer* data, not the schedule table itself (UNCONFIRMED exact relationship; this screen mixes two different data sources — see `PAGES_AND_COMPONENTS.md`).

---

## Notes on scope not covered above

- Room management (add/activate/deactivate a room): trivial single-field forms (`add_room_popup.dart`, `edit_room_popup.dart`) calling `cp.addRoom`/`cp.editRoom`. Not detailed as a numbered flow since there is no multi-step logic.
- The clinic "Dashboard" (`reservationTicketDashboard` route) and its ticket/offer reporting (`SalesOfferDashboardByType`, shared with the `internalTicket` module via `InternalTicketProvider`) is a cross-module reporting screen, not a clinic-specific business flow; see `API_DOCUMENTATION.md` and `BUSINESS_LOGIC.md` for the shared-dependency note.
