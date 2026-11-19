# Clinical Module — Deep Dive: Roles & Permissions (verified against source)

Scope: every screen reachable from the Clinical module, verified by reading the actual
Garas Flutter source (`D:\garasApp\garas-app-flutter`), not just docstrings or UI
inference. This supersedes the general statements in `docs/ROLES_AND_PERMISSIONS.md`
for anything clinical-specific; where the two disagree, this file is the one backed by
a direct source read (file:line cited for every claim).

## 1. Menu-level gating (`web_drawer_clinical.dart`)

The entire Clinical sidebar section is built in
`lib/GUI/drawer/webDrawer/web_drawer_clinical.dart`. Gating here is **not** a boolean
role flag — it is a **hardcoded check on the literal user id `"1"`**:

```dart
if (up.userId == "1")  // repeated 4 times, see below
```

| Menu item | Route | Gate | Effect when `up.userId != "1"` |
|---|---|---|---|
| **"Clinic Admin"** heading | *(none — it's a `Text`, not a `drawerField`, has no `onTap`/route at all)* | `up.userId == "1"` | Heading not rendered. **This is why `/sideMenu` never navigated anywhere when clicked in the live app — it isn't a link, it's a section label that only exists for user id 1.** |
| Clinic Reservation (booking grid, by doctor) | `mainReservationRoute` | `up.userId == "1"` | Menu item not rendered — but the route itself has no guard, so a user who knows the URL can still open it (see §2). |
| Reservation Tickets Dashboard | `reservationTicketDashboardRoute` | `up.userId == "1"` | Same — hidden from menu only, route unguarded. |
| Clinical Reservation Reports | `clinicalReservationReportsRoute` | `up.userId == "1"` | Same — hidden from menu only, route unguarded. |
| Clinical Setting (Doctors Schedule, by room) | `doctorScheduleRoute` | **none** | Always visible to anyone with Clinical access. |
| External Ticket Schedule Table | `externalTicketScheduleTableRoute` | **none** | Always visible. |
| Clinic Dashboard (18 department cards) | `dashboardClinicRoute` | **none** | Always visible. |

**Why the live test session could reach "Clinic Reservation" / "Tickets Dashboard" /
"Reports" despite this gate:** the logged-in session used during verification evidently
has `userId == "1"`. For any other real user, those three menu entries disappear
entirely (menu-level only — see the next point for why that's not a real security
boundary).

**Important for the new app:** `userId == "1"` is a hardcoded debug/dev-account check,
not a role system — almost certainly a leftover from development, not an intentional
permission model. Do **not** port this pattern into the new frontend. The new app's
authorization for these three screens needs a real decision from the backend owner —
nothing in the client code defines who *should* see them; it was gated to a single
hardcoded account id only.

## 2. Route-level gating: there is none

None of the three `userId == "1"`-gated screens re-check that condition once you're
inside them (`main_reservation.dart`, `reservation_ticket_dashboard.dart`,
`external_ticket_orders.dart` — none reference `up.userId == "1"` anywhere in their own
`build()`). The restriction is **menu-visibility only**; the screens are reachable by
direct route navigation regardless of `userId`. Confirmed by grepping each screen file
for `up.` usage and finding no such check.

## 3. Per-screen gating inside each screen (verified)

| Screen (file) | `up.` flags found | What they gate |
|---|---|---|
| Clinic Dashboard (`Dashboard/dashboard_clinic_screen.dart`) | **none at all** | All 18 department cards shown to anyone who reaches the screen — no per-card role filtering in this file. (A given card's *destination* module may have its own gate once you're inside it — out of scope for this doc.) |
| Doctors Schedule / by-room admin setup (`doctor_schedule.dart`) | **none** — `UserProvider up` is consumed in the `Consumer2` but never referenced in the file body | "+ Schedule" and "+ Room" buttons, and the whole admin grid, are open to **anyone** who can reach the Clinical module. No admin-only restriction exists in the client. |
| Clinic Reservation / by-doctor booking grid (`main_reservation.dart`) | `up.closeMyShift` (line ~145) | Shows/hides the "Treasury" button (manual open/close-balance trigger) in the header. Separately, `up.openMyShift` (checked in `initState`, matches existing `BUSINESS_LOGIC.md` docs) forces the blocking `OpeningDailyTreasuryPopup` before the user can do anything if no treasury is open today. |
| Opening/closing treasury popup (`open_daily_treasury_popup.dart`) | `up.systemAdmin` (lines ~74, ~174) | Does **not** gate whether the popup can be dismissed/bypassed — it only changes *where* Cancel/back navigates to: `systemAdmin` → `sideMenuRoute` (home); non-admin → `Navigator.pop` (previous screen). A subtle UX difference, not an access gate. |
| Daily Treasury History — POS variant (`daily_treasury/daily_treasury_history_for_pos.dart`) | `up.closingBalanceEditor` (line ~795) | Gates whether a **closed** (non-opening) treasury row's "edit closing balance" action is clickable. Opening-balance rows are never editable regardless of role (`!dailyTreasury[index].isOpeningBalance` is required too). |
| Daily Treasury History — Clinical variant (`daily_treasury/daily_treasury_history_for_clinical.dart`) | none found beyond stamping `creatorId`/`creatorName` from `up.userId`/`up.userName` | No edit-gating found in this file (contrast with the POS variant above — worth confirming they don't silently diverge further if/when you build the new app's treasury-history screen). |
| Reservation Tickets Dashboard (`reservation_ticket_dashboard.dart` → shared `SalesOfferDashboardByType` widget, from the **internalTicket module**) | **none** | No role check anywhere in the shared widget. `creatorId` is driven purely by the user-editable "Creator" multi-select filter, defaulting to `''` (empty = all creators, no restriction) on load. **Everyone who reaches this screen sees tickets from all creators by default** — there is no automatic "my tickets only" scoping here (see the Reports screen below for a contrasting case). |
| Clinical Reservation Reports (`clinicalReports/external_ticket_orders.dart`, class `ExternalTicketsOrdersWeb` — also reused from/shared with the **internalTicket module** via `InternalTicketProvider itp`) | `up.posAdmin`, `up.internalTicketAdmin`, `up.internalTicketAccountant` | See §4 — this screen has real, non-trivial role-based data scoping that the Tickets Dashboard above does not. |

## 4. The one real "my data vs. all data" scoping rule found (Reports screen)

`clinicalReports/external_ticket_orders.dart` (`ExternalTicketsOrdersWeb`) is the
screen behind "Clinical Reservation Reports". It has **three distinct role-driven
behaviors**, all verified at the cited line numbers:

1. **List view default** (`getData()`, line 88): `itp.creatorId = up.userId` on every
   load — the on-screen table defaults to **your own orders only**.
2. **List view is user-overridable by anyone** (lines 475–528, the "Creator" field):
   any user, regardless of role, can open the Creator dropdown and pick a different
   creator, or clear it entirely (`itp.creatorId = ""` = all creators). There is **no**
   role check gating this dropdown itself — it is not an admin-only control. So any
   user can, in principle, browse any other creator's reservation orders through this
   screen, as long as they know to open the filter.
3. **Export (XLS/PDF) re-enforces the restriction regardless of the UI filter**
   (lines 626–629 for Excel, 657–660 for PDF):
   ```dart
   userId: up.internalTicketAdmin || up.internalTicketAccountant
       ? itp.creatorId      // whatever is currently selected/cleared in the Creator filter
       : up.userId,          // forced to your own id, ignoring whatever the Creator filter shows
   ```
   A non-admin, non-accountant user who has filtered the on-screen list to "All
   Creators" or to someone else's name will still only receive **their own** orders in
   the exported Excel/PDF — the export silently re-scopes to `up.userId`. Only users
   with `up.internalTicketAdmin` or `up.internalTicketAccountant` get the export to
   respect whatever creator filter is currently active on screen.

4. **`up.posAdmin`** (lines 422, 443) separately gates the "Store Name" / `from_store`
   filter's dropdown interaction (tapping it, and its clear button, do nothing unless
   `up.posAdmin` is true). This filter field appears to be inherited wholesale from a
   shared internal-ticket/POS reports component — it is unclear it has any real meaning
   for *clinical* reservation orders specifically (UNCONFIRMED whether it's dead/vestigial
   in this context or intentionally reused).

**Implication for the new app:** the on-screen Reports list and its export can
legitimately disagree on scope for a non-privileged user (list shows what they picked
in the filter, export silently shows only their own data) — this is a real, surprising
behavior from the original app that should be a deliberate product decision in the new
app, not an accident carried over.

## 5. "lineAdmin" / elevated-role concept — does the clinical module have one?

**No clinical-specific equivalent was found.** The clinical module does not define or
check any flag named `lineAdmin`, `clinicalAdmin`, or similar. The only elevated-role
flags it actually reads are **reused from other modules**:
- `up.posAdmin` — POS module's admin flag, reused for the Store filter in Reports.
- `up.internalTicketAdmin` / `up.internalTicketAccountant` — Internal Ticket module's
  roles, reused for Reports export scoping (§4).
- `up.systemAdmin` — a global flag, used only for the treasury-popup navigation nuance
  (§3), not for gating any clinical action.
- `up.closingBalanceEditor`, `up.openMyShift`, `up.closeMyShift` — these read as
  dedicated treasury-related permission flags (not tied to a specific module by name),
  used exactly as already documented in `BUSINESS_LOGIC.md`.

This project's memory notes a `lineAdmin = superAdmin except approvals` pattern from
the **transportation** module, and a `hideTransportationPrices` price-hiding flag from
the same module — **neither pattern exists in the clinical module**. No
price-hiding flag of any kind was found anywhere in the clinical source (grepped the
whole `clinicalReservation/` tree for `hide`, `Hide`, `price` + role combinations: no
matches). Clinical prices (consultation/examination fees, treasury balances, report
totals) are shown to everyone who can reach the relevant screen, unconditionally.

## 6. Admin CRUD dialogs — zero gating found (verified, not assumed)

Grepped every admin create/edit dialog in the module for `up.` usage; **none** of them
reference any role flag at all (the only hits were commented-out dead code in
`add_doctor_dialog.dart`, not active):

- `rooms/add_room_popup.dart`
- `rooms/edit_room_popup.dart`
- `move_doctor_schedule.dart`
- `move_reservation_from_schedule.dart`
- `add_doctor_dialog.dart`
- `add_doctor_speciality_dialog.dart`
- `add_doctor_schedule.dart`

All seven are reachable and fully usable by **anyone** who can open their parent
screen — there is no "only admins can add a doctor / move a schedule / edit a room"
restriction anywhere in the client. (UNCONFIRMED whether the backend enforces anything
server-side on these endpoints — the client sends no role/permission header beyond the
standard auth token, per `API_DOCUMENTATION.md`.)

## 7. Summary table

| Screen/Action | Required flag(s) | Effect when flag is false/absent |
|---|---|---|
| "Clinic Admin" menu heading | `up.userId == "1"` | Not rendered (not a real screen — no route exists) |
| Clinic Reservation menu entry | `up.userId == "1"` | Menu item hidden; **route still directly reachable** |
| Reservation Tickets Dashboard menu entry | `up.userId == "1"` | Menu item hidden; **route still directly reachable** |
| Clinical Reservation Reports menu entry | `up.userId == "1"` | Menu item hidden; **route still directly reachable** |
| Doctors Schedule (by room, admin setup) | none | N/A — always visible, always usable |
| External Ticket Schedule Table | none | N/A — always visible |
| Clinic Dashboard (18 cards) | none | N/A — always visible |
| Treasury button on booking screen | `up.closeMyShift` | Button hidden |
| Blocking open-treasury popup | `up.openMyShift` (to trigger) | Popup never auto-shown if false |
| Treasury popup cancel destination | `up.systemAdmin` | Goes to previous screen instead of home — UX only, not a gate |
| Edit closing balance (POS treasury history) | `up.closingBalanceEditor` | Row not clickable |
| Reports: Store filter interaction | `up.posAdmin` | Field inert (no-op on tap) |
| Reports: list "Creator" filter | none (open to all) | N/A — anyone can view any creator's orders on screen |
| Reports: XLS/PDF export scope | `up.internalTicketAdmin \|\| up.internalTicketAccountant` | Export forced to `up.userId` regardless of on-screen filter |
| All 7 admin CRUD dialogs (doctor/room/schedule/specialty add, move) | none | N/A — always usable by anyone with Clinical access |
| Any clinical price/total/balance figure | none | N/A — never hidden by role (no `hideClinicalPrices`-style flag exists) |

## 8. Open questions (UNCONFIRMED, could not verify client-side)

- Whether the backend (`testcoreapi.garassolutions.com` / `garasf.garassolutions.com`)
  independently enforces any of the above server-side — the client sends no
  role-specific header on the unguarded admin-dialog endpoints beyond the normal auth
  token (per `API_DOCUMENTATION.md`), so if there is enforcement it's invisible from
  the Flutter source alone.
- Whether `up.userId == "1"` is actually meant as "the single company superadmin
  account" (plausible, since every company using this system would have a
  first-created user with id 1) rather than a true dev-only leftover — functionally
  the same risk either way for a multi-company system, but worth asking the backend
  team directly before deciding how to replicate (or deliberately NOT replicate) this
  in the new app.
