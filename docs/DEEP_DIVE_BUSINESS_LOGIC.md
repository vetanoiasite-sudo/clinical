# Deep Dive — Business Logic (supersedes/extends `BUSINESS_LOGIC.md`)

Read-only, line-by-line re-verification of `D:\garasApp\garas-app-flutter`'s clinical module.
All references are `file:line` as of this pass. Nothing in the Garas repo was edited.

---

## 1. Treasury gate (confirmed, exact mechanism)

Source: `lib/GUI/screens/clinicalReservation/schedule_reservation_to_people/main_reservation.dart:67-109`

```dart
if (up.openMyShift && cp.allMedicalDailyTreasuryBalance.dailyTreasury.isEmpty) {
  // ...fetch today's balance...
  if (result && cp.allMedicalDailyTreasuryBalance.dailyTreasury.isEmpty) {
    showDialog(barrierDismissible: false, ... OpeningDailyTreasuryPopup(...));
  }
}
```

- Gate condition is exactly `up.openMyShift == true` AND no open "ExtClinics" treasury row for today (`getAllMedicalDailyTreasuryBalance(type: "ExtClinics", isOpeningBalance: true, createdById: up.userId)`).
- **If `up.openMyShift` is `false`, this entire block is skipped.** The popup never shows and nothing else blocks booking — a user without the `openMyShift` permission can book freely with no open treasury at all. This is not "booking blocked with no path forward"; it's simply **no gate applies** to that role.
- The popup itself is `barrierDismissible: false` (confirmed blocking modal, can't be dismissed by tapping outside).
- Separately, `up.closeMyShift` (a different flag) only controls whether the manual "Treasury" button is shown in the app bar (`main_reservation.dart:145`) — it does not affect the auto-popup gate.

## 2. Serial number logic (confirmed, exact algorithm)

Source: `lib/Providers/clinical_provider.dart:801-852`

`getListOfSerialReserved(...)` fetches the already-used serials for a doctor/schedule/day, then immediately calls `getNewSerialToReservation(numberOfHold: ...)`:

```dart
void getNewSerialToReservation({int? numberOfHold}) {
  if (numberOfHold != null) {
    for (int i = 0; numberOfHold >= i; i++) {
      getListOfSerialReservedModel.data.add(i);   // pads 0..numberOfHold into the "reserved" set
    }
  }
  getListOfSerialReservedModel.data.sort(...);
  int max = getListOfSerialReservedModel.data.last;
  List<int> notReserved = [for (i=1..max) if (i not in reserved) i];
  numberOfReservation = notReserved.isNotEmpty
      ? (notReserved.first <= 0 ? '1' : notReserved.first.toString())
      : (max + 1).toString();
}
```

- This is a genuine "first available gap" algorithm: it fills freed/cancelled serial numbers before incrementing past the max.
- **Important and not previously documented**: it treats the schedule's `holdQuantity` as a block of PRE-RESERVED serials `0..holdQuantity` (inclusive) by injecting them into the reserved set before computing the gap. So auto-assigned new serials always start **after** the hold range — the hold block effectively reserves the lowest serial numbers for something other than normal auto-assignment (see §4).

## 2b. `adjustAndConvertSerials` defect — CONFIRMED, exact location

Source: `lib/GUI/screens/clinicalReservation/move_reservation_from_schedule.dart:458-468`

```dart
await cp.adjustAndConvertSerials(          // line 458 — result is awaited and discarded, never assigned
  list1: cp.selectedResList,
  list2: cp.getListOfSerialReservedModel.data,
);

bool result = await cp.moveReservationsToScheduleDoctor(   // line 463
  ...
  reservationsList: cp.selectedResList,    // line 468 — the ORIGINAL list, unadjusted
);
```

`adjustAndConvertSerials` itself (`clinical_provider.dart:1801-1861`) is implemented correctly (bump-until-free, per-reservation). The bug is purely at the call site: its return value is never captured, so `moveReservationsToScheduleDoctor` sends each reservation's **original** serial (`reservationsList[i].serial`, `clinical_provider.dart:1661`) to `MoveReservationListToAnotherSchedule`. If the target schedule already has a reservation with that serial, the move request will contain a duplicate serial. **Confirmed real, not speculative.**

I searched for the same pattern (`await someAdjustFn(...)` with a discarded, unused result immediately followed by a request built from the un-adjusted source) elsewhere in `clinical_provider.dart` and the `clinicalReservation` screen folder and found no other occurrence — this looks like a one-off defect, not a systemic pattern.

## 3. `PercentageType` — stays UNCONFIRMED, now with exhaustive evidence

Exhaustive grep for `percentageType`/`PercentageType` across the whole `lib/` tree (41 matches) shows it is used **only** as:
- a dropdown value captured on the `AddDoctorSchedule` form (`add_doctor_schedule.dart`) and sent to the backend as `PercentageTypeID` in the `addDoctorSchedule`/`updateDoctorSchedule` request bodies (`clinical_provider.dart:1355-1356`, `:1414`);
- a read-only display field (`percentageTypeName`) echoed back on schedule models (`doctor_schedule_model.dart`, `doctor_schedule_by_room_model.dart`, `get_doctor_schedule_by_doctor_model.dart`) and shown as plain text on schedule cards (`daily_calendar.dart`).

**No file in the Flutter codebase performs any arithmetic with `percentageTypeId`/`percentageTypeName`.** There is no commission calculation, no revenue-share math, nothing. This strongly supports (but can't 100% prove a negative) that the effect is entirely server-side — the client is a pure pass-through. Treat as confirmed-backend-only; do not invent a client-side formula when reimplementing.

## 4. Capacity / hold — client enforces almost nothing (confirmed)

Source: `lib/GUI/screens/clinicalReservation/schedule_reservation_to_people/slots_to_add_reservation.dart:44-46, 150-202, 419-448`

- The slot-picker grid renders exactly `capacity` numbered slots (or more, if already-existing reservations exceed capacity — `itemCount` is `max(existing.length, capacity)`, `:419-431`). The first `holdNumber` (`= schedule.holdQuantity`) slots are visually marked "Hold" and always rendered grey regardless of booking state (`:186-187`).
- **Tap behavior** (`:153-175`):
  ```dart
  onTap: () {
    if (localDataCard == null && (index + 1) > holdNumber) {
      // empty slot beyond the hold range → opens AddReservation with this explicit serial
    } else {
      // occupied slot (any index), OR an empty slot inside the hold range
      showAnimatedDialog(data: localDataCard!, ...);   // null-asserts localDataCard
    }
  }
  ```
  For an **empty hold-range slot** (`localDataCard == null` and `index+1 <= holdNumber`), this branch calls `localDataCard!` on a null value — a latent null-assertion crash. I could not confirm from static reading alone whether this path is actually reachable in the live app (it may be that hold-range slots are never rendered as tappable in practice, or the backend never returns an empty hold slot in a shape that reaches this code) — **flag as UNCONFIRMED whether users hit this**, but the code as written has no guard there.
- **There is also an unconditional "Add Reservation" button below the grid** (`:434-448`) that opens `AddReservation` directly with no serial pre-filled and no capacity check at all — staff can always book past capacity through this path; the auto-assigned serial will simply be `max+1` per §2's algorithm.
- **Net effect: `capacity` is advisory/visual only on the client.** Nothing in the Flutter code refuses a booking because capacity is reached. Whether the backend enforces it server-side is unconfirmed (plausible, not visible from the client).

## 5. Recurring schedule date-range — confirmed what the client sends, expansion itself is server-side

Source: `lib/Providers/clinical_provider.dart:1317-1371` (`addDoctorSchedule`), `move_doctor_schedule.dart:52-57`

- Defaults confirmed: `AddDoctorSchedule`'s add-mode defaults `fromDate = today`, `toDate = today + 365 days` (matches `docs/USER_FLOWS.md` flow 1).
- The client sends exactly one `StartDate`, one `EndDate`, and one `WeekDayID` per schedule (a single weekday, not a multi-select — confirmed, matches existing docs). **The client does not expand this into a list of concrete dates anywhere** — no loop generating "every Tuesday between X and Y" exists in the Dart code. The expansion ("every matching weekday in the range is bookable") is an inference from behavior, not something directly observable in the client; mark the exact interpretation **UNCONFIRMED (server-side)**.
- Found and resolved an extra field not in the original docs: `addDoctorSchedule`/`updateDoctorSchedule` accept an optional `Period` body field. Traced every caller: for the **clinical** module's own `add_doctor_schedule.dart` it is never passed (always omitted). It **is** passed by the unrelated `superPark` module's `add_park_schedule.dart` (a unit/duration dropdown specific to that module). **Not relevant to the clinical module being rebuilt — ignore `Period` for this project.**
- `MoveDoctorSchedule` (whole-schedule move to another doctor) always sends `fromDate: cp.currentDay, toDate: cp.currentDay` (`move_doctor_schedule.dart:213-214`) — **despite the endpoint accepting a date range, this dialog only ever moves the current day's instance**, not the whole recurring series going forward. Worth replicating faithfully: "move doctor schedule" in the new app should be a single-day action, not a bulk recurring-series move, unless product wants to change that behavior.

## 6. Reservation types & the parked-reservation `PatientTypeID` quirk — confirmed

- `Consultation`/`Examination`/`Addons` are mutually-exclusive reservation-type selections in `AddReservation` (`add_reservation.dart`), each driving which price (`examinationPrice`/`consultationPrice`/per-item addon price) is used for the cash-change calculator (see §7).
- `Patient Type` is a **real, required, user-facing dropdown** (`PatientTypeDropdownWeb`) on the normal `AddReservation` form — confirmed required for submission (`add_reservation.dart:1180`, part of the submit-button's enabling condition `cp.selectPatientTypeId.isNotEmpty`). Its actual DDL options are backend-populated and not enumerable from the client code; what ID `'1'` specifically means is **UNCONFIRMED** (likely "first/default option" but not provable from Dart alone).
- `addParkReservation` (`clinical_provider.dart:1080-1162`) hard-codes `"PatientTypeID": '1'` (`:1132`) with the original conditional left commented out directly above it (`:1131`) — **confirmed exactly as flagged in the original docs**, not speculative. Every parked/queued reservation is sent with Patient Type ID `'1'` regardless of what the caller actually intended, which silently discards that classification for parked bookings. Also confirmed: `addParkReservation` reuses the same `addMedicalReservation` endpoint and adds a `NumberOfTickets` header (`:1114`) not present on the normal booking call.

## 7. Payment/pricing — simpler than assumed, documented precisely

Source: `lib/Providers/clinical_provider.dart:728-761`, `add_reservation.dart` (multiple `calPayment` call sites)

- `calPayment({cost})` is a **cash-tendered / change-due calculator only**: `paymentCalRest = enteredAmount - cost`. It is NOT a discount or total-price formula.
- `cost` passed to it depends on the selected reservation type:
  - `Examination` → `widget.dataOfReservation.examinationPrice`
  - `Consultation` → `widget.dataOfReservation.consultationPrice`
  - `Addons` → **hard-coded `'0'`** (`add_reservation.dart:380, 733`) — the change calculator does **not** account for add-on item prices at all when "Add-ons" is the selected reservation type.
- `addNumberOfPayment` is a numeric-keypad digit-concatenation helper (builds up `payedNumberController`/`visaNumberController` text one tap at a time) gated by `paymentMethodId` (`'1'` = cash, `'2'` = visa) — not a validation or calculation function itself.
- Each add-on line item carries its own `totalPriceAfterDiscount` field (used when rendering the printed PDF receipt via the `pw` package, `add_reservation.dart:1780`), implying per-item discounts are computed **server-side** and simply returned/displayed — no client-side discount math found.
- **No unified "base price + sum of add-ons" total exists anywhere in the client.** Consultation/Examination bookings and Addons bookings appear to be two separate booking shapes/flows rather than one booking with an itemized total. Treat this as confirmed from the client's perspective; if the real UX combines them, that combination happens server-side.

## 8. Other findings not covered above

- **`MoveDoctorSchedule` vs `MoveReservationFromSchedule` hit genuinely different endpoints** (confirmed via `end_points_constant.dart:573-574`): `MoveReservationsToAnotherDoctor` (body: `OldDoctoreID`, `NewDoctorID`, `From`, `To`, `DoctorScheduleId`) for the whole-schedule move, vs `MoveReservationListToAnotherSchedule` (body: `ReservationsWithSerialList: [{ReservationID, Serial}]`, `OldScheduleID`, `NewScheduleID`, `NewReservationDate`) for the individual-reservations move. These were both already listed in `API_DOCUMENTATION.md` (#20 and the one backing flow 6) but not cross-referenced to their exact provider methods — now confirmed unambiguously.
- `resetAddReservationForm()` (`clinical_provider.dart:763-797`) is a full-form reset called after a successful booking — confirms the form is fully re-initialized (no stale patient/doctor/type carried into the next booking), useful for replicating "what should clear after save" behavior faithfully.

---

## Summary of resolution status (8 points)

| # | Topic | Status |
|---|---|---|
| 1 | Treasury gate | **Fully resolved** — exact condition and no-permission behavior confirmed |
| 2 | Serial number logic | **Fully resolved**, plus the hold-range interaction (new finding) |
| 2b | `adjustAndConvertSerials` defect | **Confirmed real**, exact lines pinpointed; no other occurrence of the pattern found |
| 3 | PercentageType | **Stays UNCONFIRMED**, now with exhaustive (41-match) evidence it's backend-only |
| 4 | Capacity/hold | **Fully resolved** — client enforces nothing; found a likely latent null-assertion bug on empty hold slots (reachability UNCONFIRMED) |
| 5 | Recurring schedule range | **Mostly resolved** — client-sent shape confirmed, weekday-expansion semantics stay UNCONFIRMED (server-side); resolved the unrelated `Period` field (not used by clinical module) |
| 6 | Reservation types / PatientTypeID | **Fully resolved** — Patient Type is a real required dropdown; the `'1'` hardcode for parked reservations confirmed exactly |
| 7 | Payment/pricing | **Fully resolved** — it's a change-due calculator, not a total-price formula; add-ons are excluded from it entirely |
| 8 | Other | Two endpoint bodies cross-referenced precisely; form-reset behavior noted |

**Most surprising finding**: `capacity` is almost entirely cosmetic on the client (§4) — there is no code path that refuses a booking for being over capacity, and the "Add Reservation" bypass button exists specifically outside the capacity-constrained slot grid.
