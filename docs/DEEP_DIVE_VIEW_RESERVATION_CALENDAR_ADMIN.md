# Deep Dive: ViewReservation, DailyCalendar, and "Clinic Admin"

Read-only investigation of `D:\garasApp\garas-app-flutter`, 2026-11-11. Follows the same
convention as the other `docs/` files: everything below is confirmed directly from source
unless marked **UNCONFIRMED**. File/line references are relative to the Garas repo.

---

## 1. `ViewReservation` (`view_reservation.dart`)

### Correction to the earlier docs
`PAGES_AND_COMPONENTS.md` called this "embedded child, not a separate route/dialog." That's
slightly imprecise: it is **not embedded inline** in `SlotsToAddReservation`'s layout. It is a
separate popup, shown via a module-level helper `showAnimatedDialog()` (defined at the bottom
of `slots_to_add_reservation.dart`, lines 459-483) that uses `showGeneralDialog` with a
`ScaleTransition` (easeOutBack curve, 300ms). "Embedded" only in the sense that it's not a
registered route — it's a dialog, like `AddReservation`/`SelectSlot`.

### How it's reached
In `SlotsToAddReservation`'s serial grid (`slots_to_add_reservation.dart` lines ~140-175), each
grid cell corresponds to `index + 1` (the serial number), compared against
`cp.medicalReservationList` to find a matching `MedicalReservationDataList` (`localDataCard`).
On tap:
- If `localDataCard == null` **and** `(index+1) > holdNumber` → the slot is genuinely empty →
  closes this dialog and opens `AddReservation(dataOfReservation: ..., numberOfSerialReserved: index+1)`
  (new booking flow).
- **Otherwise** (the slot has a reservation, OR the slot's serial number is `<= holdNumber`) →
  calls `showAnimatedDialog(data: localDataCard!, ...)`, i.e. opens `ViewReservation`.

**Flag (possible bug):** the `else` branch force-unwraps `localDataCard!`. If a slot's serial is
`<= holdNumber` (reserved for "park"/queued tickets — see `addParkReservation`,
`API_DOCUMENTATION.md` #19) but no reservation has actually been created for it yet,
`localDataCard` is still `null` and this would throw a null-check exception. **UNCONFIRMED**
whether hold slots are always pre-populated server-side (making this unreachable in practice) or
this is a live crash risk — not verifiable from the client code alone.

It is **not** reachable from `DailyCalendar`'s per-cell "⋯" popup menu — that menu only has Move /
Edit / Move Reservation (see §2). Tapping the card body itself (not the "⋯") on the **booking**
screen (`main_reservation.dart`) opens `SlotsToAddReservation`, which is how you'd eventually land
on `ViewReservation` for an occupied serial.

### What it displays
- Header: patient name (large), serial number (orange, bold), print icon, close (X) icon.
- Reservation date (if present), formatted `EE dd MMM yyyy`.
- Speciality name, payment method name (2-column row).
- If `childsDataList` is non-empty (the reservation has linked child records — consultations
  and/or add-ons added on top of an examination): a horizontal scrollable row of colored chips,
  one per child, showing each child's `type` string. Chip color: light blue if the **parent**
  reservation's type is "Examination", else orange.
- Footer row: reservation type name + price (`examinationPrice` if type is Examination, else
  `consultationPrice`).

### Actions (exactly these three — no "Edit" and no "Mark as seen" exist on this screen)
1. **Print** (icon, top-right) — calls `printReservation(...)` (defined in `add_reservation.dart`
   line 1431, shared with `AddReservation`). Generates a PDF receipt entirely client-side (package
   `pdf`, 200pt-wide thermal-receipt layout, company logo via `getMyClientData`, Arabic font
   loaded from `assets/fonts/arabic.ttf`). **Does not open a browser print dialog or download
   it** — instead it POSTs the raw PDF bytes to `http://127.0.0.1:3000/print`
   (`add_reservation.dart` ~line 1941), i.e. it expects a **local print-bridge service** running
   on the staff machine on port 3000 that accepts `Content-Type: application/pdf` POSTs and
   drives a physical receipt printer. This local service is not part of this Flutter repo —
   **UNCONFIRMED** what it is (a separate desktop app/driver), but any standalone reimplementation
   needs an equivalent bridge, or must fall back to a browser print/PDF-download flow.
2. **Add Consultation** — shown only if `type == Examination` **and** a
   `dataOfScheduleByRoomOrDoctor` was passed. Opens `AddReservation(..., consultationShowOnly:
   true, parentId: <this reservation's id>)` — adds a consultation as a **child record** linked
   to this reservation via `parentId`, not a new top-level booking.
3. **Addons** — shown whenever `dataOfScheduleByRoomOrDoctor` is non-null. Opens
   `AddReservation(..., addonsShowOnly: true, parentId: <this reservation's id>)` — same
   parent/child linkage, for inventory add-on items instead of a consultation.
4. **Return Reserved** (always shown, red) — opens a `WarningDialog` confirmation. On confirm,
   calls `cp.addMedicalReservation(...)` with `type: ReservationType().returnType`, `serial: '0'`,
   `parentID: <this reservation's id>`, reusing `doctorId`/`doctorScheduleId`/`patientId`/
   `patientTypeId`/`paymentMethodId` from the original and `reservationDate: cp.currentDay`
   (**today**, not the original reservation's date). **Important business-logic nuance: a
   cancellation is implemented as creating a brand-new reservation record of type "Return" linked
   by `parentID` — the original record is never deleted or mutated.** On success: clears local
   doctor-schedule cache, re-fetches `getDoctorScheduleByDoctorName` and
   `getMedicalReservationList` to refresh the grid, then closes the dialog.

**New endpoint/field note:** `ReservationType().returnType` is a 4th reservation type value (on
top of the already-documented Examination/Consultation/Addons — see
`DATA_MODELS.md`/`BUSINESS_LOGIC.md` `ReservationType`) used specifically for cancellations. Add
this to the `ReservationType` enum documentation if not already present.

---

## 2. `DailyCalendar` — correction: it IS the shared grid, used by both screens

### Key correction
The earlier docs described `DailyCalendar` as a separate "calendar-style rendering of the same
schedule data as the main grid," implying a 3rd distinct view the user can toggle to. **That's
not accurate.** `DailyCalendar` (`daily_calendar/daily_calendar.dart`) is a single reusable,
parameterized widget, and it **is** the actual grid implementation for **both**:
- `doctor_schedule.dart` (admin, room-grouped) — instantiates it with `addMoreOption: true` and no
  `onShowDialogItem` (confirmed at `doctor_schedule.dart` line 251: only `addMoreOption` and
  `onSearchKey` are passed — tapping an event card does nothing beyond what the "⋯" popup offers).
- `main_reservation.dart` (booking, doctor-grouped) — instantiates it with `addMoreOption: false,
  isReservationScreen: true`, and **does** wire `onShowDialogItem` to open
  `SlotsToAddReservation(dataOfReservation: value)` (confirmed at `main_reservation.dart` lines
  312-340).

So there is exactly **one** grid component, not two/three different ones — the two screens differ
only in (a) what `scheduleData` they feed it (room-grouped via
`getDoctorScheduleByRoomHandler` vs. doctor-grouped via `getDoctorScheduleByDoctorName`, per the
earlier `API_DOCUMENTATION.md` entries #3 and #5) and (b) these constructor flags. There is no
user-facing toggle/tab to switch between "calendar view" and "grid view" — the component itself
always renders the same half-hour time-axis grid layout; "DailyCalendar" is just its class name.

A third caller exists outside the Clinical module: `lib/GUI/screens/superPark/park_schedule.dart`
uses it with `parkCard: true`, which switches the **left header card** rendering entirely (shows
a company-logo + "Full Day Ticket" styled card instead of the normal name/subtitle header) — this
is the SuperPark module, out of scope for Clinical, noted only for completeness.

### Layout mechanics (confirmed from source, `daily_calendar.dart`)
- Left column (300px): one row per `scheduleData` entry (a Room, in admin mode, or a Doctor, in
  booking mode via `isReservationScreen`), each showing name + either a room icon/count (admin) or
  the specialty text (booking) — `DailyCalendarSideHeaderCard`.
- Right side: a horizontal time axis of **49 half-hour columns** (00:00 to 24:00, 80px per
  half-hour = 3920px total scrollable width) and, per row, event cards (`DailyCalendarScheduleCard`)
  absolutely positioned by `left = (minutesSincemidnight / 30) * 80`, `width = (durationMinutes /
  30) * 80`.
- Left-column vertical scroll and right-grid vertical scroll are synced to each other
  (`controller1`/`controller2`, mutual-echo listeners) so row headers stay aligned with their grid
  row. Horizontal scroll of the time axis uses a separate `cp.timeScrollController`.
- Top-of-column highlight: the current half-hour slot is highlighted (`MyColors.lightBejColor`)
  only when `cp.isToday()` is true — i.e. "now" is only indicated when viewing today's schedule.

### The per-cell "⋯" popup menu — confirmed exact behavior (only present when `addMoreOption: true`, i.e. admin/room screen only)
Three items, in this exact order:
1. **Move** → opens `MoveDoctorSchedule(scheduleDate: <this schedule object>, onSubmitted: () {})`
   — moves the entire recurring schedule slot to a different doctor. (Matches
   `PAGES_AND_COMPONENTS.md`'s existing one-line description; not yet deep-dived field-by-field
   here — see "Still not covered" below.)
2. **Edit** → opens `AddDoctorSchedule(roomId, roomName, scheduleDate: <this schedule object>,
   onSubmitted: () {})` — the **same dialog widget** used by the "+ Schedule" button, just
   pre-populated (confirms the existing docs' note that one widget serves both add and edit).
3. **Move Res** → opens `MoveReservationFromSchedule(scheduleDate: <this schedule object>,
   onSubmitted: () {})` — already fully documented in `USER_FLOWS.md` flow 6; this finding only
   adds the exact UI trigger point (the daily-calendar event card's "⋯" menu, not a separate
   top-level action/button).

On the booking screen (`addMoreOption: false`), no "⋯" menu/icon appears at all — tapping the
event card body itself is the only interaction, and it opens `SlotsToAddReservation` directly.

---

## 3. "Clinic Admin" — it is NOT a screen. It's a non-interactive section label.

This fully explains why the live app's "Clinic Admin" menu item never navigated anywhere no
matter what account/permissions were used — **it isn't a route for anyone, ever.**

Source: `lib/GUI/drawer/webDrawer/web_drawer_clinical.dart` (confirmed this is the exact file
rendering the live menu — its item order matches the live screenshot precisely: Clinic Admin,
Clinic Reservation, Reservation Tickets Dashboard, Clinical Reservation Reports, Clinical Setting,
External [Ticket] Schedule table, Dashboard).

"Clinic Admin" (`LocaleKeys.clinicAdmin` → `"Clinic Admin"`) is rendered as a plain `Text` widget
(bold, underlined, non-interactive — no `onTap`, no route) that acts as a **visual section header**
for three of the six items below it. It is **not** wrapped in any button/InkWell/GestureDetector.

**The actual, significant finding:** that "Clinic Admin" section header, and the three menu items
grouped under it, are gated by:

```dart
if (up.userId == "1")
```

— a **hardcoded literal check against one specific user ID**, not a role/permission flag (nothing
like `up.isClinicalAdmin` or similar from `ROLES_AND_PERMISSIONS.md`). The three items gated this
way:
- **Clinic Reservation** → `mainReservationRoute` (the day-to-day booking grid, documented in
  `USER_FLOWS.md` flow 5 / this session's `ClinicReservationEN/AR` design screen)
- **Reservation Tickets Dashboard** → navigates to `reservationTicketDashboardRoute` (note: its
  `route:` field is set to `createInternalTicketRoute`, a copy-paste leftover — the `onTap`
  handler is what actually navigates, to `reservationTicketDashboardRoute`; the `route:` prop
  itself may only affect active-state highlighting, not navigation — **UNCONFIRMED** what
  `route:` is used for internally, but the `onTap` is unambiguous)
- **Clinical Reservation Reports** → `clinicalReservationReportsRoute`

The other three items (**not** gated by the userId check, always visible to anyone who can see the
Clinical drawer at all):
- Clinical Setting → `doctorScheduleRoute` (admin room-grouped schedule screen)
- External Ticket Schedule table → `externalTicketScheduleTableRoute`
- Dashboard → `dashboardClinicRoute`

### Why this matters for the new app
This is very likely leftover dev/debug scaffolding (a hardcoded user-ID gate is a common
"temporary" pattern that never got replaced with a real permission check) rather than an
intentional design. **Do not replicate this hardcoded-ID gate in the new standalone app.** The
new app needs a real decision — made by the user/stakeholder, not inferred by me — about who
should actually be allowed to see Clinic Reservation / Tickets Dashboard / Reservation Reports;
`ROLES_AND_PERMISSIONS.md` should be extended to cover this explicitly rather than carrying the
hack forward. Also worth confirming server-side: **UNCONFIRMED** whether the backend API
endpoints behind these three screens enforce any authorization themselves, or whether the
`userId == "1"` check is the *only* gate (client-side menu visibility is not access control if the
API has no server-side check) — this needs a backend-side audit beyond what the Flutter client
reveals.

### Still not covered by this deep dive (out of my assigned scope, flagging for a future pass)
- `MoveDoctorSchedule` dialog's full field-by-field behavior (only its trigger point and one-line
  purpose were confirmed here).
- `doctorScheduleRoute`'s full page (`doctor_schedule.dart`) beyond its `DailyCalendar`
  instantiation — e.g. the room search/sort bar, pagination, and the "+ Room" dialog it must also
  open somewhere (not located in this pass).

---

## New endpoints / fields found (not yet in `API_DOCUMENTATION.md` / `DATA_MODELS.md`)

- `ReservationType().returnType` — a 4th `ReservationType` value (alongside Examination,
  Consultation, Addons) used when "returning"/cancelling a reservation via `addMedicalReservation`
  with `serial: '0'` and `parentID` set to the original reservation's id. Uses the same
  `addMedicalReservation` endpoint (`API_DOCUMENTATION.md` #18) — no new endpoint, just a new enum
  value and calling convention (self-referential parentID for a cancellation-as-new-record).
- Local print-bridge dependency: `POST http://127.0.0.1:3000/print` with raw PDF bytes
  (`Content-Type: application/pdf`) — not a Garas backend endpoint, but an infrastructure
  dependency (local receipt-printer bridge service) that the new app's print/receipt feature must
  account for or replace.
