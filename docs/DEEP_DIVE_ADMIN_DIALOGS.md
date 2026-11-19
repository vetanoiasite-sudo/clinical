# Deep Dive: Admin Create/Edit/Move Dialogs

Line-by-line verification of the clinical module's admin CRUD dialogs, superseding the
summary-level mentions in `PAGES_AND_COMPONENTS.md` and `USER_FLOWS.md §1`. Read-only
pass against `D:\garasApp\garas-app-flutter`; nothing in that repo was modified.

**Correction to earlier docs:** `DATA_MODELS.md` previously said doctor creation "lives
under a generic User concept" with no dedicated CRUD found. That is wrong — there IS a
dedicated clinical-module endpoint, `CreateDoctorUser` (see §1 below). Update
`DATA_MODELS.md`/`SHARED_DEPENDENCIES_RESOLUTION.md` accordingly.

---

## 1. Add Doctor — `AddDoctorDialog` (`add_doctor_dialog.dart`)

Opened via the "+" icon next to the Doctor-Name field inside `AddDoctorSchedule` (see §2),
i.e. it's a nested create-on-the-fly dialog, not a standalone menu item we found routed
elsewhere in the clinical module.

**Fields** (all `CustomTextField` except where noted):
- First Name (EN) — `cp.firstNameDoctorController` — **required**
- Middle Name (EN) — `cp.middleNameDoctorController` — optional
- Last Name (EN) — `cp.lastNameDoctorCtrl` — **required**
- First Name (AR) — `cp.firstNameDoctorControllerAR` — **required** (client-side check is
  actually `firstNameDoctorController.text.isEmpty || firstNameDoctorControllerAR.text.isEmpty`,
  so both EN+AR first name are required together)
- Middle Name (AR) — `cp.middleNameDoctorControllerAR` — optional. **Bug confirmed in
  source** (line 231-232 of `add_doctor_dialog.dart`): the submit call passes
  `middleName: cp.middleNameDoctorControllerAR.text` and
  `middleNameAR: cp.middleNameDoctorControllerAR.text` — both English and Arabic middle
  name are sent from the **same** (Arabic) controller. The English middle-name field the
  user types into (`middleNameDoctorController`) is read but never actually submitted.
- Last Name (AR) — `cp.lastNameDoctorCtrlAR` — **required**
- Mobile — `cp.mobileControllerDoctor`, digits-only input formatter, paired with a
  `CountryCodePicker` (`cp.keyMob`, default favorite `+20`/`EG`) — **required**
- Email — `cp.emailControllerDoctor` — optional (auto-generated if left empty, see below)
- Password — `cp.passwordControllerDoctor`, marked with a required-star in the UI but
  **not actually validated as required** — optional (auto-generated if left empty)

**Validation sequence** (in order, first failure wins, via `showSnackBar`):
1. First name EN empty OR first name AR empty → "please add first name"
2. Last name EN empty OR last name AR empty → "please add last name"
3. Mobile empty → "please add phone number"
4. Else: submit

**Auto-fill on submit** (only if left blank):
- Password defaults to `DateFormat("dd.MM.yyyy.hh.mm.ss.aa").format(DateTime.now())` (a
  timestamp string used as a throwaway password)
- Email defaults to `"<timestamp><firstName>@<firstName>"` (e.g. `11.11.2026.09.15.00.AMahmed@ahmed`)
- Mobile defaults to `"0"` if somehow still empty at this point (dead code in practice
  since mobile is already required above)

**Submit:** `cp.addDoctorUser(...)` → `POST /Medical/CreateDoctorUser` (see endpoint
detail below). On success: form reset (`cp.resetAddDoctorForm()`), dialog closes. No
refresh of the parent `AddDoctorSchedule` doctor-picker is triggered automatically — the
new doctor is not auto-selected into the Doctor Name field (unlike the patient-registration
flow which does auto-select the new patient — these two "quick add" flows behave
inconsistently).

**Not exposed in this dialog's UI** (present as optional provider params but no field in
the form): gender, date of birth, landline, nationality, branch, department, team/specialty
on creation, job title, active flag (`cp.doctorActive`, defaulted elsewhere, no toggle
visible in this file). Whether a wider "Add Doctor" form exists elsewhere (e.g. the
internalTicket module's "combined version" referenced in `PAGES_AND_COMPONENTS.md §4`)
was not re-checked here — out of scope for this pass (clinical module only, per directive).

---

## 2. Add/Edit Doctor Schedule — `AddDoctorSchedule` (`add_doctor_schedule.dart`)

Opened from the "Doctors Schedule" (by-room) admin screen's **"+ Schedule"** button (add
mode, `scheduleDate.id` empty) or from a schedule card's "Edit" action (edit mode,
`scheduleDate.id` populated). Confirms and corrects `USER_FLOWS.md §1`.

**Defaults on open (add mode only — these are skipped entirely in edit mode):**
- `intervalFrom = "12:00 AM"`, `intervalTo = "11:59 PM"`
- `fromDate = today`, `toDate = today + 365 days`

**Fields, left to right, top to bottom:**

Row 1:
- **Percentage Type** — dropdown (`DoctorSchedulePercentageTypeDropdownWeb`) — sets
  `doctorSchedulePercentageTypeID`/`Name`. No required-indicator in UI; optional on submit.
- **Doctor Name** — dropdown (`WorkerNameDialog`) — **only openable when
  `scheduleDate.id` is empty**, i.e. the doctor cannot be changed once a schedule exists
  (edit mode shows the doctor name read-only, tap does nothing). Next to it, a "+" icon
  button opens `AddDoctorWithSpecialityDialog` (note: this is a **different** file from
  `AddDoctorDialog` — `internalTicket/internal_ticket_create/add_doctor_with_speciality_dialog.dart`
  — i.e. the clinical module's own "+ Schedule" quick-add-doctor button actually opens the
  **internalTicket module's** combined doctor+specialty dialog, not `AddDoctorDialog`.
  **This is a real cross-module coupling point** not previously flagged in
  `SHARED_DEPENDENCIES_RESOLUTION.md` — add it there.)
- **Doctor Speciality** — dropdown (`DoctorScheduleSpecialityDropdownWeb`, filtered by
  `doctorId`). Gated two ways: (a) only openable in add mode (`scheduleDate.id.isEmpty`),
  (b) within add mode, only openable once a doctor is selected
  (`doctorScheduleDoctorNameId.text.isNotEmpty`) — tapping the dropdown-arrow icon
  specifically (not the field itself) when no doctor is picked shows a "select doctor"
  error snackbar; tapping the field body or pressing a key silently does nothing (no
  snackbar) in that case — **inconsistent feedback between the two tap targets**.
- **Doctor Status** — dropdown (`DoctorScheduleStatusDropdownWeb`) — always editable,
  both add and edit mode.

Row 2:
- **Room** — dropdown (`DoctorScheduleRoomsWidgetDropdownWeb`) — editable in both modes
  (no add/edit gating observed here, unlike Doctor Name/Speciality).
- **Week Day** — dropdown (`DoctorScheduleWeekdaysListDropdownWeb`) — single weekday only,
  no gating observed, editable in both modes based on this file (contradicts an implicit
  assumption that weekday shouldn't change in edit mode — **UNCONFIRMED** whether the
  backend accepts a weekday change on edit; `updateDoctorSchedule` does send `WeekDayID`).
- **Hold Quantity** — numeric text field (`cp.holdQuantity`), double-digit input formatter.
  This is the same field referenced elsewhere in the docs as `numberOfHold` for the
  serial-collision check in the reservation-move flow.
- **Branch Name** — dropdown (`BranchWidgetDropDownWeb`, `hideAllBranches: true` when
  opened via the dropdown-arrow icon specifically, but **not** hidden when opened via the
  field tap or keyboard handler — same two-tap-targets inconsistency as Speciality above,
  this time affecting whether "All Branches" appears as a selectable option). Next to it,
  a "+" icon opens `AddEditBranchWeb` (a **systemAdmin**-module dialog — another
  cross-module coupling point, generic branch management, not clinical-specific).

Row 3:
- **Capacity** — numeric (`cp.capacity`), double-digit formatter.
- **Examination Price** — numeric (`cp.examinationPrice`), double-digit formatter.
- **Consultation Price** — numeric (`cp.consultationPrice`), double-digit formatter.
- **Date range** — custom from/to date+time picker pair:
  - From Date: tappable **only in add mode** (`scheduleDate.id.isEmpty`); has a red
    "previous day" stepper button that is **always active regardless of mode**
    (decrements `fromDate` by one day even in edit mode, where the date text itself can't
    be tapped to open a full picker — an inconsistent/likely-unintended affordance).
  - From Time (`intervalFrom`): always tappable (both modes), opens a time picker.
  - To Date: tappable in **both** add and edit mode (no `scheduleDate.id.isEmpty` guard
    here, unlike From Date) — confirmed asymmetry: From Date is add-only, To Date is
    editable in edit mode too. This matches `updateDoctorSchedule` sending `EndDate` but
    not `StartDate`.
  - To Time (`intervalTo`): always tappable.
  - Red "next day" stepper for To Date: always active.

**Submit — Add mode:** `cp.addDoctorSchedule(...)` → `POST /Medical/AddDoctorSchedule`.
Body: `DoctorID`, `Capacity`, `IntervalFrom`/`IntervalTo` (reformatted from `"hh:mm a"` to
`"HH:mm:ss"` 24-hour), `ConsultationPrice`, `StatusID?`, `StartDate`, `EndDate`, `RoomId`,
`PercentageTypeID?`, `ExaminationPrice`, `WeekDayID?`, `TeamID?` (**note: the specialty is
sent under the key `TeamID`, not `SpecialityID`** — specialty and "team" are the same
concept at the API layer), `HoldQuantity?`, `Period?` (provider param exists, never
populated from this dialog's UI — **dead/unused param**, UNCONFIRMED what it's for),
`BranchID?`.

**Submit — Edit mode:** `cp.updateDoctorSchedule(...)` → `POST /Medical/EditDoctorSchedule`.
Body: `ID`, `Capacity`, `IntervalFrom`/`IntervalTo` (same reformatting), `ConsultationPrice`,
`StatusID` (required here, unlike add), `EndDate?`, `RoomId`, `PercentageTypeID`, `ExaminationPrice`,
`WeekDayID`, `HoldQuantity`. **Note: `DoctorID`, `StartDate`, and specialty/`TeamID` are NOT
sent on edit** — confirms the doctor/specialty/start-date are immutable once a schedule
exists, matching the UI gating described above.

**On success (both modes):** re-fetches the by-room grid
(`cp.getDoctorScheduleByRoomHandler(day: cp.currentDay, currentPage, numberOfItemsPerPage)`),
calls the parent's `onSubmitted` callback, closes the dialog. No snackbar confirmation is
shown here (unlike Add Room/Add Speciality, which do show a success snackbar) —
**inconsistent success feedback across the admin dialogs**.

---

## 3. Add Specialty — `AddDoctorSpecialityDialog` (`add_doctor_speciality_dialog.dart`)

Opened from the "+" icon referenced in some specialty dropdown (exact trigger site not
re-traced in this pass — out of scope; the dialog itself is fully documented here).

**Fields:**
- Speciality (name) — `cp.specialityNameController` — **required**
- Description — `cp.specialityDescriptionController` — optional

**Validation:** only checks speciality name non-empty → else snackbar "Pleas Add
Speciality Name" (typo "Pleas" confirmed as-is in source, not a transcription error).

**Submit:** `cp.addDoctorTeamId(departmentID: "2", description, name, isActive: true)` →
`POST /Admin/AddEditTeamIndex`. **This is a generic Admin-module endpoint, not a
clinical-specific one** — `departmentID: "2"` is hardcoded in this call site to mean
"clinical/medical department" within a shared cross-module "Team" concept. This is a
cross-module coupling point: adding a specialty here writes to the same generic Team table
used elsewhere in the app (e.g. HR/internal departments), scoped only by the hardcoded
department ID. Flag this in `SHARED_DEPENDENCIES_RESOLUTION.md` — the new standalone app
must either replicate this exact `departmentID: "2"` convention or confirm with backend
whether a clinical-specific specialty endpoint should be used instead. Body sent:
`DepartmentID`, `Name`, `active` (lowercase key, inconsistent with the rest of the API's
PascalCase convention — confirmed as-is), `description` (also lowercase).

**On success:** clears both controllers, closes dialog. **No list refresh triggered** —
caller is responsible for re-fetching the specialty dropdown data itself next time it
opens (dropdowns are presumably re-fetched on every open, not cached — UNCONFIRMED,
not traced here).

---

## 4. Move (all reservations of) a Schedule to Another Doctor — `MoveDoctorSchedule` (`move_doctor_schedule.dart`)

**Correction to the original plan:** this is NOT a "move the recurring schedule slot to a
different doctor permanently" dialog as the file name might suggest. Reading the source,
it moves that **one schedule's reservations for a single day** (`fromDate = toDate =
cp.currentDay`) to a different doctor — functionally a variant of reservation-moving, not
schedule-moving, despite the class name and file name. It is a genuinely different UI/flow
from `MoveReservationFromSchedule` (`move_reservation_from_schedule.dart`, already
documented in `USER_FLOWS.md §6`) but both ultimately exist to move reservations off a
schedule — they just use **different backend endpoints** and different selection models:

| | `MoveDoctorSchedule` | `MoveReservationFromSchedule` |
|---|---|---|
| What moves | **All** reservations under the schedule, for today only (no per-reservation selection UI) | **User-selected subset** of today's reservations (multi-select cards) |
| Target picker | Pick a new **doctor only** (`WorkerNameDialog`, filtered by `scheduleDate.specialityId` so only same-specialty doctors are offered) — no target date/room/schedule picker | Pick a new doctor **and** a target date **and** a specific target schedule card (3-step) |
| Endpoint | `POST /Medical/MoveReservationsToAnotherDoctor` | `POST /Medical/MoveReservationListToAnotherSchedule` (already documented) |
| Confirmation step | None — single Update button, no confirm dialog | Yes — explicit "confirm move" dialog |
| Serial handling | Not applicable (same schedule/room/time, only doctor changes) | Serial collision bug already documented in `USER_FLOWS.md §6` |

**Fields:**
- Current Doctor Name — read-only display (`cp.doctorScheduleDoctorName`), **not actually
  tappable despite having an `onTap` defined** — the `onTap`/dropdown-opening code for it
  is commented out in source (lines 104-115), so this field is permanently display-only in
  practice, not just "read-only but technically interactive" as the `readOnly: true` prop
  alone would suggest.
- New Doctor Name — dropdown (`WorkerNameDialog`, `specialtyId: widget.scheduleDate.specialityId`
  — constrains the picker to doctors of the same specialty as the schedule being moved).
  **Required** in practice (no explicit empty check found in this file — submitting with
  an empty new-doctor-id would send an empty `NewDoctorID` to the backend;
  **UNCONFIRMED** what the backend does with that — likely a 400, not verified here).
- A read-only `DailyCalendarScheduleCard` preview of the schedule being moved (doctor,
  room, specialty, capacity, prices, time range) — informational only, not editable here.

**Submit:** `cp.moveReservationsToAnotherDoctor(scheduleId, newDoctorId, oldDoctorId,
fromDate: cp.currentDay, toDate: cp.currentDay)` → `POST /Medical/MoveReservationsToAnotherDoctor`.
Body (already in `API_DOCUMENTATION.md` #20, confirmed unchanged): `OldDoctoreID` (typo
confirmed), `NewDoctorID`, `From`, `To`, `DoctorScheduleId`.

**On success:** re-fetches the by-room grid (same `getDoctorScheduleByRoomHandler` call as
§2), calls `onSubmitted`, closes dialog.

---

## 5. Add/Edit Room — `AddRoomPopup` (`lib/GUI/screens/clinicalReservation/rooms/add_room_popup.dart`)

This **is** a clinical-module-specific dialog (lives under
`clinicalReservation/rooms/`), not a shared cross-module Rooms screen — correcting the
open question from the original pass. It's the dialog behind the live app's **"+ Room"**
button on the "Doctors Schedule" admin screen, and also behind an edit-room action
(exact trigger site for edit mode not re-traced — out of scope).

**Fields:**
- Room Name — `cp.doctorScheduleAllRoomName` — **required**
- Room Activation — checkbox (`cp.roomActivation`), **only shown when `widget.roomId` is
  non-empty**, i.e. only in edit mode. In add mode there is no active/inactive toggle at
  all — new rooms presumably default active server-side (**UNCONFIRMED** default value).

**Validation:** room name empty → snackbar "please add room name".

**Submit — Add mode (`roomId == ""`):** `cp.addRoom(roomName)` →
`POST /Medical/DoctorRoom/AddDoctorRoom`. Body: `{"Name": roomName}` only — no branch, no
capacity, no other fields at creation. On success: success snackbar, clears controller,
calls `widget.onChange()` (parent refresh callback — note this is the ONLY one of these
five dialogs whose add-path explicitly triggers a parent refresh callback on success;
edit-mode room save below does NOT call `onChange()`), closes dialog.

**Submit — Edit mode (`roomId != ""`):** `cp.editRoom(roomId, roomName, isActive)` →
`POST /Medical/DoctorRoom/UpdateDoctorRoom`. Body: `{"Id", "Name", "Active"}`. On success:
success snackbar, clears controller, closes dialog — **does NOT call `widget.onChange()`**,
meaning the parent room list grid is not told to refresh after an edit (only after an
add) — likely a bug/oversight, worth flagging if replicating this exact behavior is not
desired in the new app.

---

## New endpoints found (not previously in `API_DOCUMENTATION.md`)

| # | Name | Method | Path | Body | Response |
|---|---|---|---|---|---|
| N1 | `createDoctorUser` — create a doctor (clinical-module-specific; corrects the earlier "no dedicated CRUD" note in `DATA_MODELS.md`) | POST (multipart) | `/Medical/CreateDoctorUser` | Multipart fields: `FirstName`, `ARFirstName`, `MiddleName?`, `ARMiddleName?`, `LastName`, `ARLastName`, `Email?`, `Mobile?`, `Active?`, `Photo?`, `Gender?`, `DateOfBirth?`, `LandLine?`, `NationalityId?`, `BranchID?`, `DepartmentID?`, `TeamId?`, `JobTitleID?`, `IsDeleted?`, `Password?`, `ConfirmPass?` (only `FirstName`/`ARFirstName`/`LastName`/`ARLastName` sent unconditionally; rest only if non-empty) | `PostResponseModel` |
| N2 | `addDoctorSchedule` | POST | `/Medical/AddDoctorSchedule` | See §2 above | `PostResponseModel` |
| N3 | `editDoctorSchedule` | POST | `/Medical/EditDoctorSchedule` | See §2 above | `PostResponseModel` |
| N4 | `addDoctorTeam` (specialty creation — shared cross-module Team endpoint, see §3) | POST | `/Admin/AddEditTeamIndex` | `DepartmentID` ("2" hardcoded for clinical), `Name`, `active`, `description` (note lowercase keys) | `PostResponseModel` |
| N5 | `addRoom` | POST | `/Medical/DoctorRoom/AddDoctorRoom` | `{"Name": roomName}` | `PostResponseModel` |
| N6 | `updateRoom` | POST | `/Medical/DoctorRoom/UpdateDoctorRoom` | `{"Id", "Name", "Active"}` | `PostResponseModel` |

`moveReservationsToAnotherDoctor` (`POST /Medical/MoveReservationsToAnotherDoctor`) is
already documented as API #20 — confirmed unchanged, now also known to be called from a
second UI entry point (`MoveDoctorSchedule`, §4 above) in addition to wherever it was
originally traced from.
