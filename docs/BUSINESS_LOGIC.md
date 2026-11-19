# Business Logic — Clinic Reservation Module

Extracted from `lib/Providers/clinical_provider.dart` and the screens under `lib/GUI/screens/clinicalReservation/`. This is a Flutter/Dart client; the authoritative business rules live on the backend (`testcoreapi.garassolutions.com` / `wcf.garassolutions.com` per `lib/DataAccessLayer/api_url.dart`), so anything marked **UNCONFIRMED** must be verified against the backend or the business owner before being relied on in a rebuild — it is not provable from this repository alone.

---

## 1. Core domain model

| Concept | Meaning | Key fields |
|---|---|---|
| **Room** | A physical examination room. | `id`, `name`; holds a list of `ScheduleByRoom`/`ScheduleByRoomOrDoctor` (its schedules). |
| **Doctor** | A staff member who can be scheduled. Created via `addDoctorUser` (multipart form: name EN/AR, email, mobile, gender, DOB, nationality, branch, department, team, job title, photo). |
| **Specialty ("Speciality")** | A doctor's medical specialty; drives the icon shown in `main_reservation.dart` via Arabic keyword matching (see `UI_UX_AUDIT.md`) and filters doctor/schedule lists. |
| **DoctorSchedule** | The recurring template: *this doctor, in this room, on this weekday, from `startDate` to `endDate`, from `intervalFrom` to `intervalTo`, with `capacity` slots and `holdQuantity` reserved/held slots, at `examinationPrice`/`consultationPrice`, under `percentageTypeId`.* One weekday per schedule row — a doctor working Sun/Tue/Thu needs 3 separate schedule rows. |
| **PercentageType** | A lookup (`DDLList`) attached to a schedule; UI never explains its effect — **UNCONFIRMED**, likely drives how the doctor's revenue share/commission is computed server-side from each reservation's price. |
| **MedicalReservation** | An actual booking: a `serial` number, a `patientId`, a `doctorScheduleId`, a `type`, a `reservationDate`, pricing, and payment info. Multiple reservations can share a schedule (up to its slot count). |
| **Serial** | The patient's queue/ticket number for that schedule+day. 1-based. Not a database id — purely a per-day, per-schedule sequence used for ordering/printing. |
| **Patient ("Client")** | Registered via `addClientPatientInfo`: name, nationality, gender, birth date, mobile, email, identity number, `salesPersonID` (the staff member who registered them). |
| **Daily Treasury (POS balance)** | A per-POS-number, per-day cash register session: opened with an `OpeningBalance`, closed with a `ClosingBalance`, and the server returns a computed `Difference` and `TotalReceipts`. |

---

## 2. Reservation types and their rules

Defined in `ReservationType` (`clinical_provider.dart`): `Examination`, `Consultation`, `Addons`, `Return`.

- **Examination** — a first/standalone visit. Priced at the schedule's `examinationPrice`. Always available as an option when creating a brand-new reservation (not when adding a follow-up to an existing one).
- **Consultation** — a follow-up. Priced at `consultationPrice`. **Requires** a parent reservation to be selected (`selectParentId` / `parentID`) — the UI looks up the patient's prior `Examination` reservations with this doctor/specialty and makes picking one mandatory; submitting without one is blocked with a translated error ("select old examination").
- **Addons** — extra billable items/products attached to a prior visit. Also requires a parent reservation, **and** at least one inventory item selected via the POS item picker (`PosProvider.offerItemsList`); serial is always sent as `'0'` (addons don't consume a queue slot). Price is **not** taken from the schedule — it comes from the selected items (`InventoryItemAndCategoryList` in the POST body), so no payment-method/amount validation gate applies to Addons the way it does for Examination/Consultation.
- **Return** — a reversal of a specific prior reservation. Created with `serial: '0'` and `parentID: <the original reservation's id>` — i.e. a *new* row linked to the original, not a delete/void of the original. Triggered from a confirmation dialog on an occupied slot in the booking grid.

**UNCONFIRMED:** whether `Return` actually refunds/cancels the parent server-side, or is purely a reporting/audit trail entry — not visible from the client.

---

## 3. Capacity vs. Hold Quantity (the slot grid)

For a given `DoctorSchedule`:

- `capacity` = total number of bookable slots for that schedule/day.
- `holdQuantity` = how many of the *lowest-numbered* serials (1..holdQuantity) are **held back** from normal walk-in booking. In the UI (`slots_to_add_reservation.dart`) these cells render grey and are not clickable to start a new booking — they can only be filled by whatever process pre-reserves them (**UNCONFIRMED** what that process is; possibly phone bookings or a VIP queue, not visible in this client) or viewed/returned if already occupied.
- The visible grid always has at least `capacity` cells, but will grow to `existingReservationCount` if more reservations exist than the nominal capacity (e.g. walk-ins beyond capacity are still shown, not blocked by the UI).
- Serial assignment for a *new, non-slot-specific* booking = the lowest integer ≥ 1 not already present in the server's "reserved serials" list for that schedule+day (`getListOfSerialReserved` + `getNewSerialToReservation`). If every integer up to the current max is taken, the next serial is `max + 1`.

---

## 4. Weekday recurrence

A `DoctorSchedule` is tied to exactly one weekday (`weekDayID`/`weekDayName`) and an active date range (`startDate`..`endDate`). To compute "what days in the next N days does this schedule occur", the client (`getDatesForWeekdays`) walks every calendar day between a start and end date and keeps the ones whose weekday name matches. This is used to let a Consultation/Addons booking be placed on a *future* occurrence of the same recurring schedule rather than only "today". The lookahead window used in `add_reservation.dart` is capped at **60 days** (or the schedule's own end date if sooner).

---

## 5. Payment validation (Examination / Consultation only; not Addons)

- Payment Method is a lookup; method id `'1'` = card/visa path (requires a non-empty **Visa Number**), method id `'2'` = cash path (requires a numeric **Payed** amount via an on-screen keypad).
  - **Note:** the numeric literal IDs `'1'`/`'2'` are compared directly in several places (`add_reservation.dart`) with no named constants — the actual mapping to "Visa"/"Cash" is defined by whatever the `PaymentMethodReservationDropdownWeb` list returns from the backend, so these literals are fragile and **must be re-derived from the live payment-method lookup**, not assumed, when rebuilding.
- For cash: `Remaining = Payed − Price` (`calPayment`). Price is the schedule's `examinationPrice` or `consultationPrice` depending on selected type. Submission requires `Remaining >= 0` (cannot pay less than the price).
- For card: only requires a non-empty Visa Number string — **no amount/validity checking of the card number itself is done client-side.**

---

## 6. Treasury (Daily POS Balance) rules

- A treasury session is scoped by **POS/Treasury Number** + **date** + **type** (`"ExtClinics"` for the clinic itself, `"POS"` for other points of sale that reuse the same backend concept).
- **Gate:** certain roles (`UserProvider.openMyShift == true`) cannot use the reservation screen at all until a treasury is open for *today* for type `"ExtClinics"`. This is checked on every load of `MainReservation` and, if not open, a non-dismissible dialog forces opening one first (system admins are exempted from the non-dismissible lock and can navigate away instead).
- Opening requires both a Treasury/POS Number and an Opening Balance amount.
- Closing requires a Closing Balance amount. The server computes and returns `Difference` and `TotalReceipts` — **the exact difference formula is not implemented or visible in the Flutter client; treat it as server-owned business logic (UNCONFIRMED).**
- A closed treasury's `Difference` can later be manually overridden by a privileged role via a separate "Edit Difference" action (`editDifferenceOrderPOS` endpoint) — this is a correction mechanism, not part of the original close calculation.
- `isOpeningBalance` is a boolean flag distinguishing "opening" vs "closing" records when listing/filtering treasury history — i.e. open and close are two different row-producing events, not one row with two timestamps (**UNCONFIRMED** the exact persistence shape; inferred from the flag's use in list filters).
- Role gate `up.closingBalanceEditor` controls whether a given user can edit a closed treasury's closing balance from the history screens (seen in `daily_treasury_history_for_pos.dart`); this is a **separate** role flag from `openMyShift`/`closeMyShift`.

### Known defects / fragile spots in the treasury flow

- `ClosingDailyTreasuryPopup` hard-codes `clintId: "10334"` when closing a POS-type treasury (`cp.closeTreasureBalanceForPOS(..., clintId: "10334", ...)`). This looks like a leftover test/debug value rather than a real client id and should be re-derived (likely from the logged-in user's actual client/company id) before reuse.
- `EditDailyTreasuryDifferencePopup`, after a successful edit, reloads the treasury list with `type: ''` (empty string) regardless of what type the treasury actually was — likely a copy-paste bug; the reload may silently return the wrong/empty dataset.

---

## 7. Reservation move/transfer logic

Two distinct "move" operations exist and are **not interchangeable**:

1. **Move a whole schedule's day to another doctor** (`moveReservationsToAnotherDoctor`) — re-assigns every reservation under one schedule, for one specific day, to a different doctor. Does not change room, time, or serials.
2. **Move selected reservations to a different schedule** (`moveReservationsToScheduleDoctor`) — the staff member hand-picks specific reservation rows and relocates them to a different schedule (which may be a different doctor, room, day, or all three), by schedule id.

### Known defect

In `move_reservation_from_schedule.dart`, the client computes a collision-avoiding serial remap via `cp.adjustAndConvertSerials(list1: selectedResList, list2: targetSchedule'sReservedSerials)` — this correctly bumps any serial that would collide with an already-booked serial on the target schedule — **but the result is discarded.** The actual API call (`moveReservationsToScheduleDoctor`) is built directly from `cp.selectedResList`, sending each reservation's **original, un-adjusted** serial. If the target schedule/day already has a reservation at that same serial, the move can send a duplicate serial to the backend. This should be fixed (use the adjusted list) before porting the business logic, or confirmed that the backend itself re-validates/reassigns serials on move (**UNCONFIRMED**).

---

## 8. Validation rules summary (client-side, by screen)

| Action | Required before submit |
|---|---|
| Add/Edit Doctor Schedule | None enforced in the UI — all fields optional from the client's perspective. |
| Add Patient | None enforced in the UI. |
| Add Reservation (Examination/Consultation) | Patient selected; Patient Type selected; payment method selected with valid visa number or sufficient payed amount; `currentDay` set; if Consultation, a parent reservation selected. |
| Add Reservation (Addons) | Patient selected; Patient Type selected; a parent reservation selected; at least one item selected. |
| Open Treasury | Opening balance + treasury/POS number non-empty. |
| Close Treasury | Closing balance non-empty. |
| Move Schedule to another doctor | A new doctor selected (no explicit empty-check seen beyond the dropdown requiring a pick). |
| Move Reservations to another schedule | At least implicitly needs a target schedule tapped; no explicit "nothing selected" guard seen on `selectedResList` before the move call. |

Because so little is validated client-side, **assume the backend is the real source of truth for required fields and allowed value ranges** when rebuilding — do not treat the absence of a client check as evidence that a field is actually optional.

---

## 9. Printing / receipts

On a successful reservation (not Return), a thermal-style PDF receipt is generated entirely client-side (`pdf` Dart package, custom Arabic font `assets/fonts/arabic.ttf`, company logo fetched live from `SalesForceClientsProvider.myClientData`) and POSTed to a **local, same-machine print service** at `http://127.0.0.1:3000/print` (not the main backend). This implies the production deployment expects a local print bridge/daemon running on the staff workstation; a web-only standalone rebuild will need an equivalent local print integration or a different printing strategy (**UNCONFIRMED what that local service's API/contract otherwise is** — only this one `POST .../print` with a raw PDF body is exercised here).

---

## 10. Known pre-existing issues (not business rules — code defects to be aware of)

- `ClinicalProvider.scrollToCurrentTime()` schedules itself recursively via `Future.delayed` to keep the schedule grid auto-scrolled to "now"; it does not cancel itself when the owning screen is disposed/navigated away from, and the `ScrollController` it drives can throw `"ScrollController not attached to any scroll views"` once the user leaves that screen while the loop is still pending. Not a business rule — a lifecycle bug to fix independently in any rebuild (e.g. drive it from a disposable `Timer`/`AnimationController` tied to the widget's lifecycle).
- The reservation-move serial-collision fix is computed but discarded (§7).
- Hard-coded `clintId: "10334"` (§6).
- `EditDailyTreasuryDifferencePopup` reload uses an empty `type: ''` (§6).

---

## 11. Shared-dependency note (read together with `API_DOCUMENTATION.md`)

The clinic "Dashboard"/reporting screen (`reservationTicketDashboard` route) renders `SalesOfferDashboardByType`, a component also used by the **`internalTicket`** module, backed by `InternalTicketProvider` (not `ClinicalProvider`). It is parameterized by `salesOfferType`/`offerType` (clinic's value: `"ExtClinics"`, from `SalesOfferClassification().extClinics` / `OffersType().extClinics` in `sales_force_offers_provider.dart`). Any "reservation ticket" sales/offer reporting logic (totals by day/month/year/duration, top doctors, categories/specialty/diagnosis breakdowns, Excel/PDF export) therefore is **not clinic-owned business logic** — it is generic ticket/offer reporting that happens to be filtered to the clinic's offer type. Extracting the clinic module standalone either needs to (a) pull this shared dashboard+provider along and keep it generic, or (b) reimplement an equivalent clinic-only reporting view against the same `offerType == "ExtClinics"` backend endpoints (`getMedicalDashboard`, `getTopDoctors`, `getMedicalByCategories`, `getInternalTicketsByTeams`, `getInternalTicketsByItemCategories`).
