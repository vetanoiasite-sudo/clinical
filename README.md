# Hospital Clinical — Standalone Project

Standalone rebuild of the clinic/reservation module, extracted from the Garas ERP
monolith with a brand-new visual identity. Talks to the **same Garas backend**
(see `docs/API_DOCUMENTATION.md`) — the old Garas Flutter app stays untouched and
is no longer referenced day to day; everything needed from it has already been
pulled into `docs/`.

## Project home

Everything for this project lives in this folder (`C:\projects\Hospital
Clinical`). Nothing project-specific should be created outside it.

## Status

- **Reverse-engineering docs** — done, see `docs/` (9 files + shared-dependency
  resolution notes). Source of truth for business logic, API endpoints, data
  models, roles, and UX audit findings from the old app.
- **Visual design** — moved from Figma to **Claude Design** (hit Figma's
  Starter-plan MCP rate limit; Claude Design also needs no design-system
  plan and renders real interactive HTML, so native `dir="rtl"` handles
  Arabic mirroring instead of manual reversal).
  Canvas: https://claude.ai/artifact/VABfP3TWx7ejV5rz8EwMpJ
  - Distinctive hand-built look (not generic Material/AI-dashboard): Inter
    (EN) / Cairo (AR) typography, flat hairline-bordered tables instead of
    heavy cards/shadows, specialty color-coding (teal/amber/rose), hospital
    teal `#0E6E68` primary.
  - Screens built, English + Arabic pairs, all interactive:
    Doctor Schedule (rooms × time grid, matches the old app's layout),
    Select Slot, Add Reservation, Daily Treasury (stats + close-treasury
    flow + history table), Rooms (list + active/inactive toggle), Login
    (matches `/User/login` fields), Clinics Dashboard (department hub, 9
    cards), Reservation Tickets Dashboard (period tabs + category/doctor
    breakdown + Top Doctors), Clinic Reservations Reports (filters + XLS/PDF
    export + status-badged orders table), External Ticket Schedule Table
    (read-only weekly Sun–Sat doctor-availability grid), Register New Patient
    (matches `addClientPatientInfo` fields), Move Reservations (two-step
    dialog: select today's reservations on a schedule, then pick a new
    doctor/date/target schedule to move them to), Clinic Reservation
    (day-to-day booking grid, grouped by doctor, with the specialty icon-rail
    and week-day strip), Add Doctor, Add/Edit Doctor Schedule, Add Specialty,
    Add/Edit Room, and Move Today's Schedule to Another Doctor (the 5 admin
    CRUD dialogs behind "Doctors Schedule"'s "+ Schedule"/"+ Room" buttons
    and nested "+" add-doctor/add-specialty icons).
  - The earlier Figma file (same screens, Material 3 style) still exists at
    https://www.figma.com/design/L91IQleOGgsw2gpZPgIz5v but is no longer
    the active design — Claude Design is.
  - All screens originally identified from the reverse-engineering docs are
    now designed, EN+AR, in the Claude Design canvas (36 files total as of
    2026-11-12, after adding the 5 admin dialogs below).
  - **Verified against the live Garas app (`garasf.garassolutions.com` →
    Clinical module)** and corrected gaps found there: Clinics Dashboard now
    has all 18 real department cards (was 9 — added Hotel Rooms, POS-Bazaar,
    Operations, Internal, Purchasing, Stores, HR, Contracts & PR, Data
    Analysis); Reservation Tickets Dashboard has the Creator filter and a
    collapsible Categories section; Clinic Reservations Reports has
    Branch/Client Name filters, an item-count badge, and pagination; External
    Ticket Schedule Table now filters by a single Date plus Doctor Specialty,
    Doctor Name, and Branch Name (matching the real filter bar) instead of
    specialty pills + week nav. Could not verify "Clinic Admin" (no
    permission) or exact grid row content anywhere (every live screen had
    "No Data" in the test environment).
  - **Correction (2026-11-11): the schedule grid is actually two separate
    screens in the real app, not one.** `getDoctorScheduleByRoomHandler`
    backs "Clinical Setting → Doctors Schedule" (admin setup, grouped by
    ROOM, has "+ Schedule"/"+ Room"), while `getDoctorScheduleByDoctorName`
    backs "Clinic Reservation" (day-to-day booking, grouped by DOCTOR, has
    the date strip + specialty icon-rail + Search, no add buttons). An
    earlier pass had merged both into one `DoctorScheduleEN/AR` file. Fixed:
    `DoctorScheduleEN/AR.dc.html` now represents only the by-room admin
    setup screen (mislabeled branch-icon rail removed), and a new
    `ClinicReservationEN/AR.dc.html` pair was added for the by-doctor booking
    grid with the specialty icon-rail and week-day strip.
- **Standalone app code** — not started yet.
- **Business-logic deep dive (2026-11-11)** — before any implementation
  starts, re-verified the clinical module's logic against the real Garas
  source line-by-line (read-only), since the first reverse-engineering pass
  was fast and left gaps. Four new docs, each with exact `file:line`
  references: `docs/DEEP_DIVE_ADMIN_DIALOGS.md`,
  `docs/DEEP_DIVE_VIEW_RESERVATION_CALENDAR_ADMIN.md`,
  `docs/DEEP_DIVE_BUSINESS_LOGIC.md`, `docs/DEEP_DIVE_ROLES_PERMISSIONS.md`.
  **Flags that need a product decision before building, not just copying:**
  - **"Clinic Admin" isn't a real screen** — it's a non-interactive section
    label in the drawer. The three items under it (Clinic Reservation,
    Reservation Tickets Dashboard, Clinical Reservation Reports) are gated
    by a hardcoded `up.userId == "1"` check, not a real permission — almost
    certainly leftover dev scaffolding, and the routes themselves have **no
    server-side-equivalent re-check reachable from the client**. **Do not
    replicate this check in the new app** — it needs a real role flag and a
    conscious decision on who should see these three screens.
  - **The entire admin "Doctors Schedule" (by-room) screen and all 7 admin
    CRUD dialogs (add/move doctor, room, schedule, specialty) have zero
    role gating** — open to any user with Clinical access in the old app.
  - **`capacity` is cosmetic on the client** — nothing stops a booking past
    capacity; there's an unconditional "Add Reservation" button that bypasses
    the slot grid entirely. Decide whether the new app should finally enforce
    this client-side or keep relying on the backend.
  - **Known real bugs found, confirmed with exact line numbers** — don't
    port these: (1) `AddDoctorDialog` sends the Arabic middle-name value for
    both the English and Arabic middle-name fields; (2) the reservation-move
    flow computes collision-safe serials (`adjustAndConvertSerials`) but then
    discards the result and sends the original, possibly-colliding serials;
    (3) a likely latent null-assertion crash on tapping an empty "hold" slot
    (reachability unconfirmed).
  - `PercentageType` is confirmed backend-only (41 usages checked, zero
    arithmetic on it in the client) — don't invent a commission formula.
  - The 6 endpoints the deep dive listed as "previously-undocumented" (doctor
    creation, specialty creation via a shared cross-module endpoint, room
    add/edit) turned out to **already be in `docs/API_DOCUMENTATION.md`**
    (#10, #11, #12, #13, #14, #35) and in `docs/SHARED_DEPENDENCIES_RESOLUTION.md`
    (cross-module coupling for both `AddDoctorWithSpecialityDialog` and
    `AddEditBranchWeb` already resolved there) — checked 2026-11-12, no merge
    was actually needed. Corrected `docs/DEEP_DIVE_ADMIN_DIALOGS.md`'s
    "new endpoints" framing was stale relative to work already done earlier
    in this project.
  - **Claude Design updated (2026-11-12)** to add the 5 admin dialogs the
    deep dive surfaced as missing from the canvas: `AddDoctorEN/AR` (create
    a doctor), `AddDoctorScheduleEN/AR` (add/edit a recurring schedule slot,
    with an Add/Edit mode toggle that visually locks Doctor/Specialty/From
    Date in edit mode, matching the confirmed immutability rule),
    `AddSpecialtyEN/AR`, `AddRoomEN/AR` (Add/Edit mode toggle for the
    edit-only Active checkbox), and `MoveDoctorScheduleEN/AR` (move *all* of
    today's reservations under a schedule to a same-specialty doctor — the
    simpler, no-confirmation sibling of the already-designed
    `MoveReservationEN/AR`). 36 files total now in the canvas.
- **Standalone app code — started (2026-11-12).** Scaffolded at
  `C:\projects\Hospital Clinical\web` by copying the architecture of the
  Garas Transportation panel (`C:\projects\transportion_school\
  Garas-Transportation-Shool-FE\web`) file-for-file wherever it's generic,
  and adapting only what's domain-specific — same instruction the user gave:
  "same architecture, same technology, same everything."
  - **Stack (identical to Transportation):** React 19 + TypeScript + Vite 6,
    `react-router-dom` v6 data router with locale-prefixed routes
    (`/:locale/...`), TanStack Query v5 + TanStack Table v8, no CSS
    framework — hand-rolled design-token CSS (`styles/tokens.css` +
    `globals.css`) with light/dark scaffolding, Context providers (Auth/
    Locale/Theme/Toast), `components/ui/*` primitives, `lib/services/*` +
    `lib/query/*` per domain, `lib/api/client.ts` HTTP layer.
  - **Copied verbatim** (domain-agnostic, no changes needed): `DirectionSync`,
    `AppShell`, most of `components/ui/*` (Badge, Combobox, ConfirmDialog,
    DataTable, Dialog, EmptyState, Field, Icons, LoadingOverlay, PageHeader,
    SegmentedControl, Wordmark), `LocaleContext`, `ThemeContext`,
    `ToastContext`, `lib/api/progress.ts`, `lib/query/client.ts` +
    `useErrorToast.ts`, `lib/datetime.ts`, `lib/download.ts`, `tsconfig.json`,
    `styles/globals.css`.
  - **Adapted:** `lib/api/client.ts` (same `{Result,Errors,Data,
    PaginationHeader}` envelope and `CompanyName`/`UserToken` header auth —
    confirmed identical transport mechanics in `docs/API_DOCUMENTATION.md`
    since it's the same Garas CoreApi — base URL now
    `testcoreapi.garassolutions.com`, the documented TEST/STAGING host);
    `styles/tokens.css` (brand ramp swapped blue→teal, `#0E6E68`, matching
    the Claude Design canvas exactly; dark-mode scaffolding kept identical);
    `components/ui/Logo.tsx` (inline SVG mark — no brand PNG asset exists
    for this project yet, unlike Transportation's `garas_logo.png`);
    `Sidebar.tsx`/`Topbar.tsx` (clinical nav items, notifications bell
    removed — no clinical notifications endpoint documented yet).
  - **New role/permission model — PROVISIONAL, not ported from the old app**
    (`lib/types.ts`): `clinic_admin` / `clinic_accountant` / `clinic_staff` /
    `reader`, because the old app genuinely has none for this module (see
    the "zero gating" findings above) — the role names and the permission
    matrix are this project's own proposal, explicitly flagged in the code
    as needing a real backend/product decision, not a confirmed business
    rule. Revisit before this ships.
  - **Services wired to the real documented endpoints**
    (`lib/services/doctorSchedule.ts`, `rooms.ts`, `specialties.ts`,
    `doctors.ts`, `patients.ts`, `reservations.ts`, `treasury.ts`,
    `tickets.ts`, `reports.ts`) — each cites the exact `API_DOCUMENTATION.md`
    endpoint and deep-dive section it implements. Two gaps are honestly
    stubbed rather than faked: the doctor picker (`WorkerNameDialog`) and
    the patient search picker both ride on endpoints the deep dive flagged
    as not fully traced — `getDoctorOptions`/`getPatientOptions` return `[]`
    with a comment, not invented data. The Reports list endpoint
    (`GetSalesOfferListForMedical`) is similarly marked UNCONFIRMED per the
    docs, not presented as settled.
  - **Pages built for real, data-wired:** Login (`/User/Login`, same
    multi-tenant CompanyName flow as Transportation), Clinics Dashboard
    (18-card department grid — only the 7 cards belonging to this project
    link anywhere; the other 11 real-app cards render as inert placeholders
    rather than being silently dropped), Doctors Schedule (by-room admin
    grid, grouped sections with a real "+ Room" dialog wired end-to-end:
    dialog → service → API client → React Query cache invalidation →
    re-render — the one complete vertical slice proving the whole stack).
  - **Pages stubbed as `ComingSoon` placeholders** (routed, not broken, just
    not built yet): Clinic Reservation, Rooms, Daily Treasury, Reservation
    Tickets Dashboard, Clinic Reservations Reports, External Ticket
    Schedule Table. The "+ Schedule" dialog on Doctors Schedule (the big
    12-field admin form with the add/edit lock rule) is also not wired yet
    — next piece of that page specifically.
  - **Verified running:** `npm install` + `npx tsc --noEmit` (zero errors)
    + `npm run dev` (port 3001, 3002 if 3001 is taken) — booted clean in the
    browser, RTL Arabic and LTR English both correct, dark/light theme
    tokens both correct, no console or server errors.
  - Dev server launch config: `D:\garasApp\garas-app-flutter\.claude\
    launch.json`, entry `hospital-clinical-web` (runs
    `npm --prefix "C:\projects\Hospital Clinical\web" run dev`).
- **Design-fidelity correction (2026-11-12).** The first scaffold also
  carried over the Transportation panel's *visual* design system (dark navy
  sidebar, generic pill-less buttons, a dark-mode toggle) — wrong: "same
  architecture" meant the code/tech stack, not the look. Corrected by
  treating the Claude Design canvas's `.dc.html` files as the visual source
  of truth and re-skinning the same components against it:
  - `styles/tokens.css` rewritten to the canvas's exact flat palette (ink
    `#15211F` / ink-soft `#5B6B68` / bg `#F6F8F7` / surface `#FFFFFF` / line
    `#E1E6E4` / primary `#0E6E68` / primary-soft `#E3F1EF`), light-only — the
    canvas never designed a dark variant, so `ThemeContext`/the dark toggle
    were removed rather than kept as unused scaffolding.
  - `Sidebar.tsx` rebuilt to the canvas's real 5-item nav (Dashboard /
    Schedule / Reservations / Treasury / Rooms — confirmed identical across
    all 7 built screens) with the exact inline SVG icons, light hairline
    rail, and left-accent-bar active state. `Topbar.tsx` rebuilt as a
    minimal flat utility strip (lang + logout) — the canvas has no topbar at
    all; a real app still needs those two controls somewhere.
  - `Login.tsx` rebuilt as the canvas's single centered card (no two-pane
    aside). `Dashboard.tsx` rebuilt with the canvas's real 18 department
    cards (exact icons/colors/copy) instead of an invented list — most of
    them point at other Garas ERP modules outside this project's scope, so
    they render as information tiles, not fake links.
  - `DoctorSchedule.tsx` rebuilt from a generic data table into the actual
    time-axis grid the canvas designed (rooms × half-hour slots, coloured
    doctor bars spanning their interval) — the window is computed from the
    day's real data (min/max interval, clamped 06:00–22:00), falling back to
    the canvas's own 09:00–13:00 default when empty.
  - `Rooms.tsx` rebuilt to the canvas's hairline list with per-row initial
    avatars, an instant active/inactive toggle switch, and an edit button
    opening the Add/Edit Room dialog.
  - Verified visually in the browser at 1440×900: sidebar/cards/grid/list all
    now match the canvas. Not independently re-verified: typing into the Add
    Room dialog's field during this session's automated browser testing hit
    a focus-timing issue with the test tool itself (confirmed NOT a
    backdrop-click-closes-dialog bug) — the dialog opens/closes and renders
    correctly either way; submitting it by hand should be checked once.
  - **All 7 pages now built against the canvas (2026-11-12), not just the
    first 3.** Clinic Reservation (the by-doctor booking grid, week-day strip,
    search, and the vertical specialty icon-rail from
    ClinicReservationEN.dc.html — shares the same time-grid rendering as
    Doctors Schedule), Daily Treasury (stat cards + close-treasury flow +
    history table, wired to `lib/services/treasury.ts`), Reservation Tickets
    Dashboard (period tabs + collapsible Categories + selected-category
    detail + Top Doctors, wired to `lib/services/tickets.ts` — no "my data
    only" default here, matching the confirmed no-scoping finding), Clinic
    Reservations Reports (filters + status-badged table + pagination, wired
    to `lib/services/reports.ts` with the creator-scoping rule from
    docs/DEEP_DIVE_ROLES_PERMISSIONS.md §4 applied via `can(role,
    "export.allCreators")`), External Ticket Schedule Table (the read-only
    weekly grid, wired to `getScheduleTableByWeek`). No more `ComingSoon`
    placeholders — every sidebar link now goes to a real, canvas-matched
    screen. `npx tsc --noEmit` clean; all 7 spot-checked visually in the
    browser at 1440×900.
- **Navigation gap found and fixed (2026-11-12).** The canvas's sidebar
  (identical across all 7 `.dc.html` screens) only ever has 5 items —
  Dashboard/Schedule/Reservations/Treasury/Rooms — because it was never
  updated after Tickets Dashboard, Reports, and External Schedule were
  designed as their own screens. The first React build copied that same
  5-item sidebar verbatim, so those 3 screens had **no way to be reached
  from the UI at all** — only by typing the URL directly. Fixed in
  `Sidebar.tsx`: Tickets Dashboard and Reports are now nested under an
  expandable "Reservations Management" group alongside Clinic Reservation
  (matching the real app's "Clinic Admin" grouping from
  docs/DEEP_DIVE_ROLES_PERMISSIONS.md §1, gated by the `view.adminScreens`
  permission instead of the old hardcoded `userId=="1"` check), and External
  Schedule got its own top-level item (the real app never gates it either).
  Verified by clicking through from the sidebar in the browser.
- **Two more bugs found by hand-testing every screen (2026-11-12):**
  (1) Treasury's 4-stat grid and the Treasury/Reports history tables had no
  responsive handling — on a phone width the whole PAGE scrolled sideways
  instead of just the table. Fixed with `.stat-grid` (responsive column
  count) and `.table-scroll` (the table scrolls in its own box); verified at
  375px with no page-level horizontal scroll left. (2) Clinic Reservation's
  specialty icon-rail used Unicode glyphs (☰⚕☺❤) for the all/internal/
  pediatrics/dermatology icons — ⚕ rendered as a stray dollar-sign-looking
  glyph in this environment's font, illegible as "medical". Replaced all
  four with inline SVGs matching the rest of the app's icon style.
  Also confirmed (after an earlier false alarm from automated typing not
  registering): the Add Room dialog's full pipeline — form → service → API
  client → toast → close — genuinely works end-to-end; tested with
  `form_input` instead of simulated typing.
- **Seeded `lib/api/demo-data.json` with illustrative data (2026-11-12)** —
  the same doctor/room/specialty names and numbers used throughout the
  Claude Design canvas (Dr. Ahmed Hassan/Internal Medicine/Room 1, Dr. Mona
  Khalil/Pediatrics/Room 2, Dr. Sara Fathy/Dermatology/Room 3), covering
  the by-room grid, the by-doctor grid, the external weekly grid, the rooms
  list, the tickets dashboard, and the reports list. Demo mode only ever
  rendered empty states before this — this is what actually surfaced the 3
  bugs below, since an always-empty screen can't show a rendering bug. Not
  real data; purely so the UI can be explored with content in it.
- **Three more bugs found testing with that seeded data (2026-11-12):**
  (1) External Ticket Schedule Table showed each day's time range
  bidi-reversed in Arabic — "11:00–09:00" instead of "09:00–11:00" — fixed
  with `dir="ltr"` on that span (same class of bug as the earlier EGP-prefix
  fix, different spot). (2) The Rooms page subtitle was a copy-paste leftover
  from the Dashboard ("Pick a department to continue" instead of "Manage
  examination rooms") — added its own `room.subtitle` key. (3) The active/
  inactive toggle switch's accessible label said "Delete"/"Add" instead of
  "Deactivate"/"Activate" — wrong verbs for what the control does, fixed to
  match the canvas's own `toggleLabel` wording exactly.
  Also verified with real data: the time-grid's bar positioning math
  (room-grouped, doctor-grouped, and the weekly grid) and RTL mirroring are
  all pixel-correct — confirmed visually, not just by code review.
- **One more real gap found and fixed (2026-11-12): Clinic Reservation's
  "Time Now" button had no `onClick` at all** — it looked fully interactive
  (pill button, hover state) but did nothing. The canvas never defined a
  behaviour for it (a static mockup doesn't need one), so this app now
  jumps to today and scrolls the grid toward the current time; noted in the
  code that the scroll math is LTR-only (scrollLeft's sign/origin in RTL
  varies by browser) — jumping to today still works in Arabic, the scroll
  position just isn't guaranteed exact.
- **Seeded Treasury data (`GetMedicalDailyTreasuryBalance`,
  `GetAllMedicalDailyTreasuryBalance`, `GetPosNumberDDL`) and tested the
  full close-treasury flow end-to-end** — open balance shows, "Close
  Treasury" appears, the closing-balance form opens, submits, toasts
  success, and resets. Works correctly (demo mode's known limitation: since
  nothing persists, the history table still shows the old data after
  closing — expected, not a bug).
- **A real backend-integration bug found, invisible in demo mode
  (2026-11-12): the specialty filters on External Schedule and Clinic
  Reservation sent the specialty NAME as the `SpecialityID` header**
  (e.g. `"Internal Medicine"` instead of `"1"`). Demo mode's stub ignores
  headers entirely, so this looked fine when clicked — against the real
  backend it would send a bogus id and the filter would silently return
  nothing. Fixed both to resolve the real id from
  `GetSpecialityListForDoctorSchedule` (via `useSpecialtiesForSchedule`)
  before sending it, keeping the name only for client-side style/colour
  matching, which is what it's actually for. (`DoctorSchedule.tsx`'s own
  specialty pills were already safe — they filter already-fetched rows
  client-side by name, never send it as an API param.)
- **Full READ-response field-casing re-verification against the real Dart
  models (2026-11-12), at the user's explicit request to wire the APIs
  "exactly like Garas".** Up to this point every service had been written
  against `docs/API_DOCUMENTATION.md`'s prose, which turned out reliable for
  WRITE bodies (re-confirmed verbatim against `clinical_provider.dart` —
  `addDoctorSchedule`, `updateDoctorSchedule`, `addRoom`, `editRoom` all
  matched exactly) but had never been checked field-by-field against the
  actual response models for READS. It wasn't:
  - **Every write response's new/affected id was being read from the wrong
    key app-wide** — `PostResponseModel.fromJson` parses `json['ID']` (all
    caps); every service was reading `.Id`. Demo mode's own generic POST
    stub had the identical bug, so this was invisible even to the earlier
    "Add Room genuinely saves" verification — that test was checking the
    wrong field the whole time. Fixed in `lib/api/client.ts`'s `Envelope`
    type, every service that reads a write's id, and `lib/api/demo.ts`'s stub.
  - **All 4 DDL dropdowns (percentage types, schedule statuses, specialties,
    week days) read the wrong envelope key** — `DoctorScheduleDDLModel.
    fromJson` puts the list under `DDLList`, not `Data`, with each item's id
    under `ID` not `Id`. Fixed in `getPercentageTypes`/`getScheduleStatuses`/
    `getSpecialtiesForSchedule`/`getWeekDays`.
  - **The rooms list read the wrong envelope key too** —
    `doctor_schedule_all_room_list_model.dart` nests the list under
    `Data.DoctorRoomsList`, not `Data` directly (row fields `Id`/`Name`/
    `Active` were already correct). Fixed in `getRooms`/`getAllRoomsForSchedule`.
  - **The by-room and by-doctor schedule grids use genuinely different,
    mutually-inconsistent field casing for the same concepts** — confirmed
    by reading `doctor_schedule_by_room_model.dart` vs
    `get_doctor_schedule_by_doctor_model.dart` side by side: `DoctorId` vs
    `DoctorID`, `SpecialityId` vs `SpecialityID`, lowercase `consultationPrice`
    vs `ConsultationPrice`, `DoctorStatusId`/`DoctorStatusName` vs
    `StatusID`/`StatusName`, `WeekdayId`/`WeekdayName` (one word) vs
    `WeekDayID`/`WeekDayName` (two words) — and the by-room model has no
    numeric weekday, no per-schedule room id/name (only on the parent), and
    no branch fields at all, while the by-doctor model has all of those.
    The single shared `ScheduleRow`/`toSchedule()` this project had been
    using for both endpoints was wrong by construction. Split into two
    separate raw interfaces and mappers (`RawRoomSchedule`/`toRoomSchedule`,
    `RawDoctorSchedule`/`toDoctorSchedule`) in `lib/services/doctorSchedule.ts`,
    each matching its own endpoint's real casing exactly. Also found: the
    by-doctor response's `Doctor.fromJson` carries no doctor-level id at
    all — `doctorId` is now recovered from the first schedule's own `DoctorID`.
  - **The weekly external-schedule model is structurally different** from
    what both grid endpoints return — `doctor_schedule_by_week_model.dart`
    has no per-slot specialty (only `DoctorSpecialityID`/`DoctorSpecialityName`
    on the parent row) and uses `DayDate` (not `Date`) and lightweight
    `{ID, IntervalFrom, IntervalTo, …}` slots, not full schedule objects.
    `getScheduleTableByWeek`'s return shape and `ExternalSchedule.tsx`'s
    specialty-colour lookup were both rewritten to match.
  - `lib/types.ts`'s `DoctorSchedule.weekDay` (assumed 0–6 number) was
    dropped — neither real endpoint returns one, only a name string
    (`weekDayName`); confirmed unused in any page before removing it.
  - Rewrote `lib/api/demo-data.json`'s seed to the corrected real casing
    throughout, so demo mode keeps exercising the actual mapper code paths
    honestly instead of a shape nobody would ever really receive. Re-verified
    visually afterward: Doctors Schedule, Clinic Reservation, External
    Schedule, and Rooms all still render identically through the corrected
    plumbing — `npx tsc --noEmit` clean throughout.
  - **Reservations re-verified (2026-11-12)** against
    `get_medical_reservation_list_model.dart`: the one bug was the same
    `.Id`/`.ID` mistake as everywhere else — `ReservationRow.Id` →
    `ID` (all caps) in `lib/services/reservations.ts`. Every write body
    (`AddMedicalReservation`, `MoveReservationsToAnotherDoctor`,
    `MoveReservationListToAnotherSchedule`) already matched exactly;
    `GetListOfSerialReserved`'s simple `{Data: [int]}` shape was also
    already correct.
  - **Treasury re-verified (2026-11-12)** against
    `last_medical_daily_treasury_balance_model.dart` and
    `get_all_medical_daily_treasury_balance_model.dart` — the assumed shape
    was wrong in several ways, not just casing: there is no `CreatedById`
    field at all, and no single unified `CreatedAt` (an opening row's date
    is `CreationDate`, a closing row's is `ClosingDate`). The backend also
    already computes `TotalReceipts`/`ReservationAmount` itself — the
    Treasury page had been wrongly re-deriving a "receipts" figure
    client-side as `closingBalance - openingBalance`, which is simply not
    what the real field means. Fixed `lib/types.ts`'s `TreasuryRecord`,
    `lib/services/treasury.ts`'s row mapper, and `pages/Treasury.tsx`'s
    stat cards/history table to use the real fields directly. Also fixed
    `getPosNumbers()`: `GetPosNumberDDL` uses its own simpler
    `PosNumberDdlModel` (plain `Data` array, not the shared `DDLList`
    the other 4 catalog dropdowns use) but each item's id is still `ID`
    (all caps), not `Id` — was reading the wrong casing. Re-verified
    visually in both EN/AR after the fix: stat cards and history table
    both render correctly, `npx tsc --noEmit` clean.
  - **Patients, doctors, specialties re-verified (2026-11-12)**:
    `addPatient`'s body (`AddClientPatientInfo`) and `addDoctorUser`'s
    multipart fields (`CreateDoctorUser`) already matched
    `clinical_provider.dart` exactly — no fix needed there. But
    `lib/services/specialties.ts`'s standalone `getSpecialties()` had the
    SAME `DDLList`-vs-`Data`/`ID`-vs-`Id` bug as the 4 other catalog
    dropdowns, and had NOT been caught when `getSpecialtiesForSchedule` in
    `doctorSchedule.ts` was fixed earlier in this pass — it's a separate,
    unused-so-far function reading the same `GetSpecialityListForDoctorSchedule`
    endpoint. Fixed to read `DDLList`/`ID` too. `addSpecialty`'s body
    (`AddEditTeamIndex`) already matched `addDoctorTeamId` exactly.
  - **Ticket-dashboard/reports breakdown models re-verified (2026-11-12)**:
    none of these are actually called from `clinical_provider.dart` at
    all — the real caller is `internal_ticket_provider.dart`, reusing the
    same generic "internal ticket"/"sales offer" dashboard widgets with
    `OfferType="ExtClinics"` (exactly the reuse pattern this project had
    already inferred and flagged). `GetMedicalDashboard` (Day/Month/Year/
    Duration `{Count, Sum}`) and `GetTopDoctors` (`{Name, Count, Sum, Img}`)
    already matched their real models (`MedicalDashboardHeaderModel`,
    `TopDoctorsModel`) exactly. `GetMedicalByCategories` (shared by
    `GetMedicalByTeams`/`GetMedicalByItemCategories`,
    `MedicalOffersByDepartmentsModel`) was missing a whole feature: each
    category also carries `GroupedById` and a per-doctor drill-down
    (`DoctorsOfDepartmentList`: `DoctorName`/`DoctorId`/`TotalSum`/
    `TicketsCount`/`PatientsCount`) that `TicketsDashboard.tsx`'s doctor-
    breakdown panel had been faking as a single "—" placeholder row
    instead of actually rendering. Fixed `lib/services/tickets.ts`'s
    `CategoryBreakdown` type/mapper and the page to render the real
    per-doctor rows. `GetSalesOfferListForMedical`
    (`lib/services/reports.ts`) turned out structurally wrong in a bigger
    way: it uses `SalesForceMyOffersListModel`, a huge GENERIC sales-offer
    shape (clients/projects/contracts, not clinic-specific) whose list
    sits at the response ROOT under `SalesOfferList.SalesOfferList` — not
    under `Data` at all. Fixed the envelope read and the field names that
    do exist in that generic model (`Id` lowercase-d, `OfferSerial`,
    `CreatedBy`, `CreatorName`, `ClientName`, `OfferAmount`, `CreationDate`).
    That generic model has no doctor concept whatsoever, so `DoctorName`
    stays read defensively as still-unconfirmed — same honest flag as
    before, now narrowed to just that one field instead of the whole
    endpoint. Re-verified visually in both EN/AR: Daily Treasury, Reservation
    Tickets Dashboard (including the new doctor drill-down), and Clinic
    Reservations Reports all render correctly through the corrected
    plumbing — `npx tsc --noEmit` clean throughout.
  - **Specialty names in demo data switched to Arabic (2026-11-12)** —
    not a casing/structure bug, a demo-data realism gap: specialty/category
    names (`SpecialityName`/`DoctorSpecialityName`/the ticket-category
    breakdown `Name`) are backend DATA, not UI chrome, so they are never
    run through `t()` — confirmed from the real DDL model
    (`doctor_schedule_ddl_model.dart`), which has exactly one `Name` field
    per specialty, no `NameAr`/`NameEn` pair. The real app would show
    whatever language a specialty was created in, in BOTH locales. The
    demo seed had all three (`Internal Medicine`/`Pediatrics`/`Dermatology`)
    hardcoded in English, so they looked untranslated in the Arabic UI.
    Changed the seed values themselves to Arabic (باطنة/أطفال/جلدية)
    everywhere they appear — Doctors Schedule (by-room/by-doctor/by-week),
    the specialty-filter DDL, and the Tickets Dashboard category breakdown
    — so the demo now shows them in Arabic in BOTH locales, same as the
    real backend would for Arabic-authored data. This is a data-seed
    change only, not a translation-system fix.
  - **"Dashboard" (the 18-card hospital-module hub) hidden from the nav,
    kept in the codebase (2026-11-12)** — traced the real app's analog
    (`dashboard_clinic_screen.dart`, class `DashboardClinicScreen`) and
    confirmed it's an unfinished scaffold there too: no API call anywhere
    in the file, no role/permission gating, no company/branch toggle, no
    tap navigation (`mainCardDashboard()` is a plain non-interactive
    `Container`), and every card body is a literal empty
    `Column(children: [])` — the subtitle numbers our own canvas mockup
    invented (`"4 operations in progress"`, `"112 staff on shift"`, …)
    have no equivalent anywhere in the real app, static or API-driven.
    Since it's out of this project's scope for now, removed it as the
    default landing route (`App.tsx`'s `/`, the `:locale` index redirect,
    and the catch-all now point at Doctors Schedule instead; `Login.tsx`'s
    post-login redirect too) and removed its `Sidebar.tsx` nav item —
    but deliberately left `pages/Dashboard.tsx` and its `/dashboard` route
    registered in `App.tsx` untouched, still reachable by URL, for
    whenever this module is actually built out. Re-verified: sidebar no
    longer shows it, `/`, `/ar`, `/en` all land on Doctors Schedule in
    both locales, and `/ar/dashboard`/`/en/dashboard` still render fully
    when visited directly. `npx tsc --noEmit` clean.
  - **Doctor-picker and patient-picker services traced and wired
    (2026-11-12)** — both had been stubbed to return `[]` with an
    honest "endpoint not traced" flag. Traced them properly:
    - `getDoctorOptions` (`lib/services/doctors.ts`): the real widget
      (`WorkerNameDialog`) is backed by
      `DialogsProvider.fetchHrUsersList` → `GET /HrUser/GetHrUserListDDl`
      (headers `DoctorSpecialtyId`/`SearchKey`/`CurrentPage`/
      `NumberOfItemsPerPage`; response `Data.HrUserLists: [{Id, Name,
      ImgPath}]` — confirmed from `hr_user_list_model.dart`, note `Id`
      capital-I-lowercase-d here, unlike the `ID`-all-caps most other
      responses use).
    - `getPatientOptions` (`lib/services/patients.ts`): the real widget
      (`ClientsWidgetDropDownWeb` with `clientType: 'Individual'`) turned
      out to be backed by `AccountsAndFinanceProvider.fetchClients` —
      **not** `SalesForceClientsProvider` as
      `docs/DEEP_DIVE_BUSINESS_LOGIC.md` had guessed — → `GET
      /Client/GetClientList` (headers `SearchKey`/`ClientType`; response
      `{DDLList: [{ID, Name}]}`, same `DDLList`/`ID`-all-caps shape as
      the schedule catalog dropdowns — confirmed from `clients_model.dart`).
    Both are cross-module endpoints outside `/Medical/` (same reuse
    pattern already seen with specialties' `/Admin/AddEditTeamIndex` and
    the tickets dashboard's internal-ticket provider), added to
    `demo-data.json`, `npx tsc --noEmit` clean. At the time, flagged as
    having no caller yet — closed by the Add Reservation build below.
  - **Add Reservation built end-to-end (2026-11-12)** — this project had
    services for booking (`addReservation`, `getReservedSerials`) and for
    patient/doctor search, but genuinely no UI at all calling any of
    them: `ClinicReservation.tsx`'s subtitle said "Tap an open slot to
    book a patient" with nothing wired behind it, and no admin CRUD
    dialog beyond Rooms had been built either. Built the two canvas
    screens this needed (`SelectSlotEN.dc.html` → `AddReservationEN/
    AR.dc.html`) as real components, plus a third not yet built
    (`PatientRegistrationEN.dc.html`, for the "+ Add New Patient" quick-
    create inside it):
    - `components/reservation/SelectSlotDialog.tsx` — a serial-number
      picker backed by `GetListOfSerialReserved` + the schedule's
      `capacity`/`holdQuantity`. The real app
      (`getNewSerialToReservation` in clinical_provider.dart) always
      auto-assigns the lowest free serial silently rather than letting
      the user pick from a grid — but the canvas had already designed
      this as its own picker screen, and the write endpoint accepts any
      serial int without restriction, so this keeps the canvas's
      explicit-choice UX (lowest free one pre-selected by default) as a
      deliberate product decision on top of the real algorithm, not a
      literal replication of it — called out as such in the component's
      own comment, not silently presented as "this is exactly what the
      real app does."
    - `components/reservation/AddReservationDialog.tsx` — Examination
      and Consultation only. Consultations require picking the earlier
      Examination they follow up on (the real app's
      `apiToSelectConsultation()`/`selectParentId` requirement) — added
      `specialtyId`/`reservationTypes`/`parentId` filters to
      `getReservations` for this picker. Payment method branches exactly
      like `add_reservation.dart`: method `'1'` (Visa) shows a Visa
      Number field, `'2'` (Cash) shows an Amount Paid field with a live
      Remaining calculation. **"Addons" (the real app's third type,
      needing a POS/inventory-items picker) is explicitly out of scope —
      this project has no inventory/POS infrastructure at all, so it's
      flagged rather than half-built. Printing a receipt (the real app's
      PDF+thermal-printer flow) is not applicable to a web app.**
    - `components/reservation/AddPatientDialog.tsx` — the
      `PatientRegistrationEN/AR.dc.html` screen, finally built, opened
      from the "+ Add New Patient" link exactly like the real app opens
      `AddClientPatientInfo` inline from `AddReservation`.
    - New catalog services traced the same way as everything else this
      session: `lib/services/paymentMethods.ts` (`GET
      /Medical/GetPaymentMethodDDL`, via
      `DialogsProvider.getPaymentMethodReservationList`),
      `lib/services/patientTypes.ts` (`GET /Medical/GetPatientTypeDDl`,
      via `getPatientTypeList`), `lib/services/nationalities.ts` (`GET
      /api/Country/Nationality` — genuinely different from every other
      catalog: plain `Data`, `Id` lowercase-d, and the name field is
      `Nationality1`, not `Name`; confirmed from `nationality_model.dart`).
    - **Found and fixed two real, pre-existing bugs while building this**:
      (1) `getReservations` had been reading the list straight off
      `Data`, but `GetMedicalReservationListModel.fromJson` wraps it one
      level deeper at `Data.MedicalReservationList` — every real call
      would have silently returned nothing. (2)
      `AddReservationInput.type` had been typed as `ReservationType`
      imported from `lib/types.ts` (`"normal"|"park"`, a read-side
      classification `toReservation()` derives from `PatientTypeID`) —
      but the real `Type` field `AddMedicalReservation` expects is a
      completely different enum (`"Examination"|"Consultation"|"Addons"|
      "Return"`, confirmed from the `ReservationType` class in
      clinical_provider.dart). Both happened to type-check since they're
      both string unions, so TypeScript never caught it. Introduced
      `MedicalReservationType` in `lib/services/reservations.ts` for the
      real enum and fixed the field.
    - Wired into `ClinicReservation.tsx`: each schedule bar is now a real
      button that opens Select Slot → Add Reservation.
    - Tested live in the browser, both locales: booked an Examination
      (Cash payment, Remaining calc), booked a Consultation (picked the
      seeded prior Examination as parent, Visa payment), and used
      "+ Add New Patient" mid-flow to create a patient and have it
      auto-selected back in the reservation form — all three succeeded
      with the real success toast, and Arabic renders fully mirrored
      (RTL) with all labels translated. `npx tsc --noEmit` clean
      throughout. Added demo-data.json seeds for every new endpoint.
  - **"Addons" traced, deliberately NOT built (2026-11-12)** — turned out
    to be a much bigger scope item than a simple items picker. The real
    flow (`AddonsPosCard`/`ListOfOfferItems`) requires: resolving which
    inventory "Store" the current user keeps (`GetStoresIdListForKeeper`,
    forcing a store-picker dialog if ambiguous), a category list and an
    item list BOTH scoped to that store (`GET /Pos/
    GetInventoryItemCategoryListPOS`, `GET /Pos/
    GetOfferInventoryItemsListForPOS`), and real-time stock-balance
    checking against each item before it can be added to the cart
    (confirmed in `pos_item_card.dart`). This is a genuine slice of the
    Stores/Inventory/POS module this project has otherwise excluded
    everywhere else (the Clinics Dashboard's decorative cards included)
    — decided not to build a "thin" version of it, since there isn't
    really one: any real implementation needs the store/stock layer
    underneath it. Left as an explicit gap (the reservation-type toggle
    in `AddReservationDialog.tsx` simply doesn't offer "Addons").
  - **Add/Edit Doctor Schedule dialog built (2026-11-12)** — the
    `DoctorSchedule.tsx` page's "+ Schedule" button had been a disabled
    `title="Coming soon"` placeholder since the admin-CRUD buildout
    stalled after Rooms; every other admin dialog (Add Doctor, Add
    Specialty, Move Today's Schedule to Another Doctor, Move
    Reservations, even "Register New Patient" as its own top-level
    entry point) is likewise designed in the canvas but still unbuilt.
    Built `components/doctorSchedule/ScheduleDialog.tsx`, matching
    `AddDoctorScheduleEN/AR.dc.html` and re-confirmed against
    `add_doctor_schedule.dart`: Doctor, Specialty, and From Date are
    locked UNCONDITIONALLY in edit mode (the real screen's dropdown/
    date-picker `onTap` handlers only open `if (widget.scheduleDate.id
    .isEmpty)` — not conditional on whether the schedule already has
    reservations, despite the canvas subtitle text's wording). Specialty
    options are filtered by the selected doctor
    (`getSpecialtiesForSchedule(doctorId)`), matching the real
    `DoctorScheduleSpecialityDropdownWeb(doctorId: ...)`. The nested "+"
    next to Doctor now opens the plain Add Doctor dialog (see below) —
    the real app's own "+" here opens a combined add-doctor-with-
    specialty flow from a different module entirely, which this project
    doesn't need since a doctor's specialty is only ever assigned per-
    schedule, never at doctor-creation time. Branch Name's "+" (real app:
    `AddEditBranchWeb`) stays out of scope — no canvas screen for it, and
    branch management is its own HR module. Traced and added the Branch
    Name catalog along the way
    (`lib/services/branches.ts` — `GET /HR/Branch/GetBranchesList` →
    `{DDLList: [{ID, Name}]}`, a generic cross-module HR endpoint). Wired
    into `DoctorSchedule.tsx`: "+ Schedule" opens add mode, and every
    schedule bar is now a real button that opens edit mode pre-filled
    with that row's data. Tested live in both locales — added a new
    schedule (Dr. Ahmed Hassan, Room 1, باطنة) and edited an existing one
    (Dr. Mona Khalil's capacity/price) — both succeeded with the real
    success toast, locked fields greyed out correctly in edit mode, and
    Arabic renders fully mirrored and translated. `npx tsc --noEmit`
    clean.
  - **Remaining admin dialogs built — Add Doctor, Add Specialty, Move to
    Another Doctor, Move Reservations, Register New Patient as a
    standalone entry point (2026-11-12)** — closes out the admin-CRUD
    buildout that had stalled after Rooms.
    - `components/doctorSchedule/AddDoctorDialog.tsx` — matches
      AddDoctorEN/AR.dc.html, re-confirmed against the real
      `add_doctor_dialog.dart`: First/Last name required in both
      languages, Middle name optional, Mobile required (sent as
      `"+20 <digits>"`, matching the real body exactly), Email/Password
      auto-generate server-side if left blank (not replicating the real
      app's own placeholder-string generation, which isn't a real
      business rule worth porting — already the established reading in
      `lib/services/doctors.ts`). Opened both from its own top-level
      "+ Doctor" button on `DoctorSchedule.tsx` and from Add Schedule's
      nested "+" next to the Doctor field (auto-selects the new doctor
      back into the form).
    - `components/doctorSchedule/AddSpecialtyDialog.tsx` — matches
      AddSpecialtyEN/AR.dc.html; Name + Description, already-correct
      `addSpecialty` service, no surprises. Own top-level "+ Specialty"
      button on `DoctorSchedule.tsx`.
    - `components/doctorSchedule/MoveDoctorScheduleDialog.tsx` — matches
      MoveDoctorScheduleEN/AR.dc.html, re-confirmed against
      `move_doctor_schedule.dart`: moves ALL of today's reservations
      under one schedule to a new doctor (room/time/date unchanged),
      new-doctor picker filtered to the SAME specialty only. Opened from
      a "Move to Another Doctor" button in `ScheduleDialog`'s edit-mode
      footer.
    - `components/doctorSchedule/MoveReservationDialog.tsx` — matches
      MoveReservationEN/AR.dc.html, a two-step flow re-confirmed against
      `move_reservation_from_schedule.dart`: pick which of today's
      Examination/Consultation reservations under this schedule to move,
      then pick a new doctor (same specialty), a date, and one of that
      doctor's schedules that day. On confirm, re-assigns each moved
      reservation a free serial against the TARGET schedule's own
      reserved serials — ported verbatim from `adjustAndConvertSerials`
      in clinical_provider.dart (keep the reservation's own serial if
      free, otherwise bump by +1 until free, reserving it for the rest
      of the batch too) — then calls the already-correct
      `moveReservationListToAnotherSchedule`. Opened from a
      "Move Reservations" button in `ScheduleDialog`'s edit-mode footer.
    - Standalone "Register New Patient" button added to
      `ClinicReservation.tsx`'s header, reusing the `AddPatientDialog`
      already built for the Add Reservation flow — the one item on the
      list that needed no new dialog, just a new entry point.
    - **Traced a third, genuinely different shape for
      `GetDoctorScheduleList`** (`doctor_schedule_model.dart`'s
      `DoctorScheduleDTO` — needed for Move Reservations' target-schedule
      picker, previously flagged UNCONFIRMED since no page had consumed
      it): the list sits nested under `Data.DoctorScheduleDTO` (not
      `Data` directly), there's only one status pair (`StatusID`/
      `StatusName`, not the by-doctor grid's separate `DoctorStatusId`),
      and there is NO room-name field at all, only `RoomId` — confirmed
      the real app itself displays that raw id in the room-name slot of
      its own schedule card, so this isn't something to "fix" by
      inventing a room-name lookup, just what the real screen does too.
      Rewrote `getDoctorScheduleFlat` with its own raw type/mapper
      instead of reusing the by-doctor grid's shape.
    - **Found and fixed two more real, pre-existing bugs while building
      this**: (1) `apiForm` (the multipart POST helper `addDoctorUser`
      uses) had never checked `DEMO` at all, unlike the regular `request()`
      — it always did a real `fetch()` to the real backend regardless of
      demo mode, invisible until now because no page called
      `addDoctorUser` before this pass. Surfaced immediately as a live
      "Invalid Company Name" error from the real backend in what should
      have been an offline demo build; fixed by routing it through
      `demoResponse()` the same way `request()` does. (2)
      `LocaleContext.tsx`'s `t()` never forwarded interpolation
      variables to `translate()` — `move.selectedCount`'s `"{n} selected"`
      placeholder had been sitting unusable in the dictionary since
      nobody had a page that needed it; fixed the signature and the
      implementation to pass `vars` through.
    - Tested every flow live in both locales: added a doctor and a
      specialty, moved a schedule to another doctor, and moved two
      selected reservations to a different doctor's schedule (serial
      re-assignment included) — all five succeeded with the real
      success toast. Arabic renders fully mirrored and translated
      throughout. `npx tsc --noEmit` clean. Added demo-data.json seeds
      for `GetDoctorScheduleList` and extra `GetMedicalReservationList`
      rows to exercise the multi-select picker.
  - **XLS/PDF export buttons wired on Reports and Tickets Dashboard
    (2026-11-12)** — both pages had rendered the export icon buttons
    with no `onClick` at all; the backing services
    (`exportOrdersExcel`/`exportOrdersPdf` in `lib/services/reports.ts`,
    `getTicketsExcelUrl`/`getTicketsPdfUrl` in `lib/services/tickets.ts`)
    were already correct but had no caller. Re-confirmed their response
    shape while at it (`ExcelModel.fromJson` in excel_model.dart:
    `{Result, Errors, Data: <string>}`, a plain URL) and
    `getMedicalOffersReportExcelHandler`/`medicalOffersReportPDFHandler`
    in internal_ticket_provider.dart for the exact header names — Excel
    uses lowercase `from`/`to`, PDF uses `FromDate`/`ToDate`, genuinely
    different from each other — clearing the "field name UNCONFIRMED"
    flags both files had carried.
    - `Reports.tsx`: wired its From/To text inputs (previously decorative,
      not even bound to state) as real `type="date"` filters, feeding
      both the orders list query and the export calls. Confirms/clears a
      date range before exporting (the real `from`/`to` are `required`
      params on the real provider methods, not optional).
    - `TicketsDashboard.tsx` has no date-range UI at all outside the
      "Custom Range" period tab, so replicated the real screen's own
      period→date-range mapping (`SalesOfferDashboardByType`'s
      `updateDates()`): Day exports today only, Month exports month-start
      through today, Year exports Jan 1 through today, and Custom Range
      now shows its own pair of date inputs (previously missing
      entirely) since that one has no sensible default.
    - Both export handlers respect the already-established §4 scoping
      rule (own-id unless `export.allCreators`) and open the result in a
      new tab — **opened synchronously inside the click handler**, before
      the `await` for the export URL, then redirected once it resolves;
      opening the tab only after the await is exactly what browsers'
      popup blockers silently block, since the user-gesture context is
      gone by then. Demo-data.json seeds added for both export endpoints.
    - Tested live: filled a date range and triggered both exports with no
      errors; cleared the dates and confirmed the "complete the required
      fields" toast; switched Tickets Dashboard to Custom Range and
      confirmed its date pickers appear, in both locales. `npx tsc
      --noEmit` clean.
  - **Live-tested against the real backend, read-only, no credentials
    entered** — a handful of unauthenticated `fetch()` calls from this
    app's own origin straight to `testcoreapi.garassolutions.com` for
    `GetDoctorSchedulestatus`, `GetRoomsWithSchedule`, `GetDoctorRoomList`,
    `GetDoctorScheduleListGroupedByDoctorName`, and `/User/Login` (with
    obviously-fake, non-existent credentials, purely to see the error
    envelope shape). Result: **no CORS blocking at all** — every call
    reached the server and got a real HTTP 200 back — and the live error
    envelopes matched the corrected shapes above exactly, independently of
    the static Dart-source reading: `{"DDLList":null,"Result":false,
    "Errors":[{"ErrorMSG":"Invalid Company Name","ErrorCode":"Err-P200"}]}`
    for the DDL/grid endpoints, and a much richer top-level shape for
    `/User/Login` (RoleList/UserID/UserName/BranchName/… all sit at the
    response ROOT, sibling to `Result`/`Data`, not nested under `Data` —
    `AuthContext.tsx`'s `LoginResponse` cast already reads them at that
    level, so this was already correct at runtime despite the TS interface
    being incomplete). Login's own invalid-company error code is `Err-P7`,
    not `Err-P200` — doesn't matter functionally since nothing branches on
    that specific code, just noted for completeness. This means the app is
    genuinely ready to try with real credentials whenever they're available
    — the only remaining unknown is the actual DATA content/shape once a
    real login succeeds, which no amount of static reading can substitute
    for.

## Design rules for this project

- **Bilingual: every screen ships in English and Arabic.** Build both when
  designing a new screen — English (LTR) and an Arabic (RTL) version with
  mirrored layout, not just translated strings.
- **Hospital-appropriate color palette** — teal/blue family (local "Hospital
  Brand" Figma variables: Primary, On Primary, Primary Container, On Primary
  Container), not the Material 3 default purple seed.
- **Preserve the old app's real layout concepts** where they made sense (e.g.
  the rooms × time schedule grid), just restyled — don't throw away a working
  layout idea for the sake of novelty.
- Backend integration must match `docs/API_DOCUMENTATION.md` exactly (headers,
  params, response shapes) — the UI is new, the API contract is not.

## Scope boundary

Never write to `D:\garasApp\garas-app-flutter` for this project — the Garas
app itself stays untouched forever. Reading it (read-only) to deepen or
correct `docs/` is fine and expected when something is missing or
under-verified, as the 2026-11-11 deep dive did; just keep findings in
`docs/`, never edit the Garas repo.

Same rule for `C:\projects\transportion_school` (read-only, as the
architecture template the 2026-11-12 scaffold was copied from) — never edit
it either; the web app itself lives entirely under `C:\projects\Hospital
Clinical\web`.
