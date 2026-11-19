# Roles and Permissions — Clinical Reservation Module

Scope: `lib/GUI/screens/clinicalReservation/**`, gated by `UserProvider` (`lib/Providers/user_provider.dart`) flags. All findings below are traced to specific file:line locations in the Garas Flutter source. Nothing here is inferred beyond what the code shows; items that cannot be confirmed from the frontend alone are called out explicitly in **Gaps / Unconfirmed**.

## 1. How permissions are loaded

`UserProvider` holds ~150 boolean flags (one per named permission/role). On login, the backend returns `userData.roleList` — a list of numeric role IDs. `UserProvider` then does, for each known permission, a check like:

```dart
if (userData.roleList.map((item) => item.roleId).contains(reservationAdminId.toString())) {
  reservationAdmin = true;
}
```

(`user_provider.dart:1348-1480`, loop over ~60 such blocks). The numeric IDs are constants in `lib/DataAccessLayer/constants.dart`, e.g.:

| Constant | Value | File:line |
|---|---|---|
| `reservationAdminId` | 173 | constants.dart:113 |
| `reservationManagementId` | 174 | constants.dart:114 |
| `reservationViewerId` | 175 | constants.dart:115 |
| `closeMyShiftId` | 206 | constants.dart:124 |
| `treasuryAdminId` | 207 | constants.dart:125 |
| `openMyShiftId` | 208 | constants.dart:126 |
| `closingBalanceId` | 223 | constants.dart:139 |

There is no local "role name" concept beyond these flags — a user simply has an arbitrary set of role IDs assigned server-side, and the frontend maps presence/absence of specific IDs to named booleans on `UserProvider`.

**Important finding:** despite their names, `reservationAdmin`, `reservationManagement`, and `reservationViewer` are **not used anywhere in the clinical module**. A repo-wide search shows they are only read in `lib/GUI/screens/hotelReservation/reservation_calendar/reservations.dart:1040-1041` and `.../view_reservation_popup.dart:411` — i.e. they gate the **Hotel Reservation** module, a sibling module, not Clinical. This is a naming collision/trap: anyone assuming these three flags control clinic access would be wrong. Treat them as **out of scope** for the clinic extraction; do not port them into the standalone clinic project as if they were clinic roles.

## 2. What actually gates the Clinical module

### 2a. Menu visibility — `lib/GUI/drawer/webDrawer/web_drawer_clinical.dart`

This is the single file controlling which clinical menu items a logged-in user sees. Findings (exact code, lines 51-153):

| Menu item | Route constant | Gate | Line |
|---|---|---|---|
| "Clinic Admin" section label | — | `up.userId == "1"` | 51 |
| Clinical Reservation (booking) | `mainReservationRoute` | `up.userId == "1"` | 64 |
| Reservation Tickets Dashboard | `reservationTicketDashboardRoute` | `up.userId == "1"` | 77 |
| Clinical Reservation Reports | `clinicalReservationReportsRoute` | `up.userId == "1"` | 91 |
| Clinical Setting (doctor schedule) | `doctorScheduleRoute` | **none** — always visible | 105 |
| Daily Treasury History | `dailyTreasuryHistoryRoute` | `up.treasuryAdmin` — but the whole block is **commented out** (dead code) | 115-129 |
| External Ticket Schedule table | `externalTicketScheduleTableRoute` | **none** — always visible | 132 |
| Clinic Dashboard (the cards screen) | `dashboardClinicRoute` | **none** — always visible | 145 |

**Interpretation:** `up.userId == "1"` is a hardcoded check against the literal string "1" — i.e. "the user whose ID is 1" (almost certainly a seeded admin/test account on this backend), not a role or permission at all. This is clearly placeholder/test gating, not a real permission system. Three of the module's most important screens (the actual booking flow, its dashboard, and its reports) are effectively hidden from every real user except account #1. The only screen with a genuine role-based gate (`treasuryAdmin`) has that gate disabled by being commented out, so today it's unconditionally hidden regardless of role.

This should be flagged to the business owner before extraction: if the goal is a standalone product for real customers, this `userId == "1"` gate cannot ship as-is — a real permission scheme needs to be designed (see Recommendations in the final summary).

### 2b. In-screen permission checks (feature-level, not menu-level)

These are the only `UserProvider` flags referenced from inside clinical screens (full-repo grep for `up.` across `lib/GUI/screens/clinicalReservation/**`):

| Flag | File:line | Screen | Effect |
|---|---|---|---|
| `up.openMyShift` | `schedule_reservation_to_people/main_reservation.dart:67` | Main Reservation (booking entry) | If true AND no treasury is open for today, forces the "Open Daily Treasury" popup (`OpeningDailyTreasuryPopup`, `barrierDismissible: false`) before the user can do anything else. Users without this flag are **not** forced through the open-shift flow at all — i.e. this flag means "this user is required to manage a treasury shift", not "this user is allowed to". |
| `up.closeMyShift` | `main_reservation.dart:145` | Main Reservation app bar | Shows/hides an icon button that opens the same treasury open/close dialog manually, on demand. |
| `up.openMyShift` | `daily_treasury/open_daily_treasury_popup.dart:73` | Open/Close Treasury popup | Combined with an empty treasury check, decides whether dismissing the popup (`onPopInvokedWithResult`) should redirect the user away. |
| `up.systemAdmin` | `open_daily_treasury_popup.dart:74-76, 174-176` | Open/Close Treasury popup | Inverted logic: if the treasury isn't open and the popup is dismissed, a **systemAdmin** is sent to the side menu (`sideMenuRoute`) on `onPopInvokedWithResult` but can just close the popup via the Cancel button (`Navigator.pop`); a **non-systemAdmin** is popped on `onPopInvokedWithResult` but is sent to `sideMenuRoute` (effectively ejected from the flow) when they press Cancel. In short: `systemAdmin` can bail out of the forced-open-shift requirement more easily than a regular user. |
| `up.closingBalanceEditor` | `daily_treasury/daily_treasury_history_for_pos.dart:795` | Treasury history (POS) table | Only when this flag is true (and the row is not an opening-balance row) does the UI let the user edit a historical closing balance. |
| `up.posAdmin` | `clinicalReports/external_ticket_orders.dart:422, 443` | "Clinical Reservation Reports" screen (see note below) | Only `posAdmin` users can open the "From Store" dropdown filter / clear it; for everyone else the field is inert. |
| `up.internalTicketAdmin` / `up.internalTicketAccountant` | `clinicalReports/external_ticket_orders.dart:626-629, 657-660` | Same reports screen | Controls the `userId` filter sent to the Excel/PDF export endpoints: admins/accountants can export for any creator (`itp.creatorId`, which can be left blank = everyone), everyone else is hard-restricted to their own `up.userId`. |

**Important finding about `external_ticket_orders.dart`:** although this file lives under `lib/GUI/screens/clinicalReservation/clinicalReports/`, its export calls use `offerType: OffersType().internalTicketOffer` (not `OffersType().extClinics`) — see lines 620 and 655. This means the screen that is reachable from the clinic drawer's "Clinical Reservation Reports" item is actually exporting **internal ticket** data, not clinic reservation data. This is either a bug or a deliberately shared screen; either way, it is a cross-module coupling that complicates extraction (see the companion `API_DOCUMENTATION.md`/overview notes on the shared `InternalTicketProvider`/`SalesOfferDashboardByType` dependency found elsewhere in this module).

### 2c. Entity-active flags — not user permissions (do not confuse with roles)

Two unrelated "active/inactive" booleans exist in the clinical domain and must not be mistaken for user permissions:

- `doctorActive` (`lib/Providers/clinical_provider.dart`, used in `resetAddDoctorForm()` and the add/edit doctor dialogs) — whether a **doctor** account is active, i.e. a property of the doctor entity, set by whoever has access to the add/edit-doctor screen. It does not gate what the current logged-in user can do.
- Room `Active` flag (`editRoom`, `lib/Providers/clinical_provider.dart`, posted as `"Active": isActive` to `updateRoom`) — whether a **room** is active/bookable, again an entity property, not a user permission.

Neither of these has any role check of its own visible in the frontend gating who may flip them — anyone who can reach the relevant add/edit dialog can toggle them (see Gaps below).

## 3. Route/feature protection summary

- **Hidden entirely** (menu item not rendered) when the gate fails: the three `up.userId == "1"`-gated items in §2a. A user without that condition cannot discover these screens via the drawer at all. (Unconfirmed whether the routes are still reachable by direct URL/deep link — see Gaps.)
- **Always visible, no gate**: Clinical Setting (doctor schedule), External Ticket Schedule table, Clinic Dashboard. Any logged-in user who can open the app can reach these three screens regardless of role.
- **Visible but behavior/fields restricted**: the `up.openMyShift` / `up.closeMyShift` / `up.systemAdmin` / `up.closingBalanceEditor` / `up.posAdmin` / `up.internalTicketAdmin` / `up.internalTicketAccountant` cases in §2b — the screen renders for everyone, but specific buttons/fields are conditionally shown, enabled, or scoped.
- No clinic-specific "read-only viewer" role was found. There is no equivalent, inside this module, of the transportation module's `hideTransportationPrices`-style display-only flag (noted for comparison per existing project memory) — prices and amounts throughout the clinic screens (consultation/examination prices, treasury balances, report sums) are not gated by any role found in this code.

## 4. Gaps / Unconfirmed

- **Server-side enforcement unknown.** Everything above is a *frontend* gate only (whether a widget is built/shown/enabled). None of it proves the backend actually re-checks these permissions on the corresponding API calls (e.g. nothing in the Flutter code confirms the server rejects `addMedicalReservation` for a user without `openMyShift`). This must be verified against the backend/API team before the standalone product relies on frontend gating alone for security.
- **Direct-route access to the `userId == "1"`-gated screens.** The drawer hides the menu entries, but this repository's router (`lib/navigationHelper/routing/router.dart`, `route_names.dart`) was not exhaustively checked in this pass for a secondary guard on `mainReservationRoute` / `reservationTicketDashboardRoute` / `clinicalReservationReportsRoute` themselves. If the router doesn't re-check `userId == "1"`, any user who knows/guesses the route name could still navigate there programmatically. **UNCONFIRMED** — flag for the API_DOCUMENTATION/PAGES_AND_COMPONENTS reviewers to check the router guard logic directly.
- **Who may create/edit doctors, rooms, specialties, percentage types, week-day templates, POS numbers.** No role check was found gating the "Add Doctor", "Add Room", "Add Doctor Schedule" dialogs themselves — only the drawer-level `userId == "1"` gate stands between a general user and these screens (since "Clinical Setting" i.e. `doctorScheduleRoute`, which hosts "Add Room"/"Add Doctor Schedule" entry points, has no gate of its own per §2a). Whether the backend enforces anything stricter is unconfirmed.
- **`up.systemAdmin` vs `up.isSystemAdmin`.** `UserProvider` defines both `systemAdmin` (constants.dart role-list driven, line ~125 per the earlier flag dump) and a separate `isSystemAdmin` field (line ~159). Only `systemAdmin` was observed being read from clinical screens; `isSystemAdmin`'s relationship to it (alias? separate concept?) was not traced in this pass — note for whoever writes DATA_MODELS.md / further role investigation.
- **No explicit "Doctor" user-type was found distinct from a generic staff/employee user.** Doctors appear only as *data* (a `Doctor`/`DoctorSchedule` record selected from a dropdown) — there is no evidence in this module of a "doctor" logging in as a user role to see their own schedule. If the product vision needs a doctor-facing login, that is new functionality, not something carried over from this code.

## 5. Recommendation flag for later (not a redesign spec — just a note)

Before extracting this module standalone, the three dead/placeholder gates (`userId == "1"`, the commented-out `treasuryAdmin` drawer entry, and the misnamed-but-unused `reservationAdmin/Management/Viewer` trio) should be replaced with a real, clinic-specific role scheme designed for the new product — reusing the *names* `reservationAdmin`/`reservationManagement`/`reservationViewer` for the clinic context would be confusing given their existing, different meaning in the hotel module of the source app.
