# Data Models — Clinic Reservation Module

> All classes below are plain Dart classes with hand-written `fromJson` factories (no code
> generation, no `json_serializable`). Every field is listed with its Dart type, whether the
> constructor marks it `required`, and the exact JSON key it's read from. Fields default to an
> empty string/false/empty list when the JSON key is missing — this is the model's own fallback,
> not necessarily a real optional field on the backend, so treat "optional" here as "optional at
> the parsing layer," not confirmed backend nullability.

## Doctor schedule domain (`lib/DataAccessLayer/model/doctor_schedule/`)

### `doctor_schedule_model.dart` — used by `getDoctorScheduleHandler` (`GetDoctorScheduleList`)

- `DoctorScheduleModel { result: bool ("Result"), errors: [ErrorsModel] ("Errors"), data: DoctorScheduleData ("Data"), paginationHeader: PaginationHeader ("PaginationHeader") }`
- `DoctorScheduleData { doctorScheduleDTO: [DoctorScheduleDTO] ("DoctorScheduleDTO") }`
- `DoctorScheduleDTO`: `id, doctorId, doctorName, capacity, intervalFrom, intervalTo, consultationPrice, statusID, statusName, startDate, endDate, roomId, percentageTypeID, percentageTypeName, examinationPrice, specialityID, specialityName, weekDayID, weekDayName, holdQuantity` — all `String`, all required in the constructor, all read with `?? ''` / `.toString()` fallbacks from the matching PascalCase JSON key (`ID`, `DoctorID`, `DoctorName`, `Capacity`, `IntervalFrom`, `IntervalTo`, `ConsultationPrice`, `StatusID`, `StatusName`, `StartDate`, `EndDate`, `RoomId`, `PercentageTypeID`, `PercentageTypeName`, `ExaminationPrice`, `SpecialityID`, `SpecialityName`, `WeekDayID`, `WeekDayName`, `HoldQuantity`).

### `doctor_schedule_ddl_model.dart` — generic dropdown shape, reused by 4+ endpoints

- `DoctorScheduleDDLModel { result: bool ("Result"), errors: [ErrorsModel] ("Errors"), data: [DDLList] ("DDLList") }`
- `DDLList { name: String ("Name"), id: String ("ID") }`

### `doctor_schedule_by_room_model.dart` — used by `getDoctorScheduleByRoomHandler` (`GetRoomsWithSchedule`), the main weekly grid

- `DoctorScheduleByRoomModel { result, errors, data: DoctorScheduleByRoomData, paginationHeader }`
- `DoctorScheduleByRoomData { rooms: [RoomData] ("Rooms") }`
- `RoomData { id: String ("Id"), name: String ("Name"), schedules: [ScheduleByRoom] ("Schedules") }`
- `ScheduleByRoom`: `id, doctorID, doctorName, specialityID, specialityName, capacity, examinationPrice, consultationPrice, intervalFrom, startDate, endDate, intervalTo, weekdayId, weekdayName, percentageTypeId, percentageTypeName, doctorStatusId, doctorStatusName, holdQuantity` (all `String`) — mapped from `Id, DoctorId, DoctorName, SpecialityId, SpecialityName, Capacity, ExaminationPrice, consultationPrice` (lowercase `c`, inconsistent with the rest — confirmed as-is in source), `IntervalFrom, IntervalTo, StartDate, EndDate, WeekdayId, WeekdayName, PercentageTypeId, PercentageTypeName, DoctorStatusId, DoctorStatusName, HoldQuantity`.

### `doctor_schedule_all_room_list_model.dart` — used by `getAllRoomsListForDoctorSchedule` (`GetDoctorRoomList`)

- `DoctorScheduleAllRoomListModel { result, errors, data: DoctorScheduleAllRoomListData, paginationHeader }`
- `DoctorScheduleAllRoomListData { rooms: [AllRoomsData] ("DoctorRoomsList") }`
- `AllRoomsData { id: String ("Id"), name: String ("Name"), isActive: bool ("Active") }` — this is a **different, simpler room shape** than `RoomData` above (no nested schedules); UI usage of this specific model was not confirmed in this pass (see API_DOCUMENTATION.md note).

### `doctor_schedule_by_week_model.dart` — used by `getScheduleTableByWeek` (`GetDoctorSchedulePerWeek`), the 7-day client-facing ticket table

- `DoctorScheduleByWeekModel { result, errors, data: [SingleDoctorScheduleData] ("Data") }`
- `SingleDoctorScheduleData { doctorName: String ("DoctorName"), doctorSpecialityID: String ("DoctorSpecialityID"), doctorSpecialityName: String ("DoctorSpecialityName"), schedulaDays: [ScheduleDataModel] ("schedulaDaysList") }` — note the JSON key casing `schedulaDaysList` (lowercase first letter, and "schedula" misspelling of "schedule" — confirmed as-is).
- `ScheduleDataModel { dayDate: String ("DayDate"), scheduleList: [ScheduleDays] ("ScheduleList") }`
- `ScheduleDays`: `id, dateFrom, dateTo, intervalFrom, intervalTo, capacity, weekDayID, dayName, branchID, branchName` (all `String`) ← `ID, DateFrom, DateTo, IntervalFrom, IntervalTo, Capacity, WeekDayID, DayName, BranchID, BranchName`.

### `get_doctor_schedule_by_doctor_model.dart` — used by `getDoctorScheduleByDoctorName` (`GetDoctorScheduleListGroupedByDoctorName`)

- `GetDoctorScheduleByDoctorModel { result, errors, data: DoctorScheduleListData }`
- `DoctorScheduleListData { doctorList: [Doctor] ("DoctorList") }`
- `Doctor { doctorName: String ("DoctorName"), doctorScheduleList: [DoctorSchedule] ("DoctorScheduleList") }`
- `DoctorSchedule`: `id, doctorID, doctorName, capacity, intervalFrom, intervalTo, consultationPrice, statusID, statusName, startDate, endDate, roomId, roomName, percentageTypeID, percentageTypeName, examinationPrice, specialityID, specialityName, weekDayID, weekDayName, doctorStatusId, doctorStatusName, holdQuantity` (all `String`) — superset of `DoctorScheduleDTO` above (adds `roomName`, `doctorStatusId`, `doctorStatusName`).

### `get_list_of_serial_reserved_model.dart` — used by `getListOfSerialReserved`

- `GetListOfSerialReservedModel { result: bool ("Result"), errors: [ErrorsModel] ("Errors"), data: [int] ("Data") }` — a flat list of already-reserved serial numbers for one schedule/day. The provider's `getNewSerialToReservation()` sorts this list and finds the first gap to compute the next free serial (see BUSINESS_LOGIC.md).

### `get_medical_reservation_list_model.dart` — used by `getMedicalReservationList`

- `GetMedicalReservationListModel { result, errors, data: DataMedicalReservation }`
- `DataMedicalReservation { medicalReservationList: [MedicalReservationDataList] ("MedicalReservationList"), paginationHeader: PaginationHeader }`
- `MedicalReservationDataList` — the central **Reservation** entity:
  - `id` ← `ID`
  - `doctorId` ← `DoctorID`
  - `doctorName` ← `DoctorName`
  - `serial` ← `Serial` (the patient's queue/turn number for the day — not a DB id)
  - `reservationDate` ← `ReservationDate`
  - `patientId` ← `PatientID`
  - `patientName` ← `PatientName`
  - `patientTypeId` / `patientTypeName` ← `PatientTypeID` / `PatientTypeName`
  - `doctorScheduleId` ← `DoctorScheduleID` (FK to the schedule slot this reservation belongs to)
  - `specialtyID` / `specialtyName` ← `SpecialtyID` / `SpecialtyName`
  - `room` ← `Room`
  - `examinationPrice` / `consultationPrice` ← `ExaminationPrice` / `consultationPrice` (lowercase `c`, confirmed as-is)
  - `doctorIntervalFrom` / `doctorIntervalTo` ← `DoctorIntervalFrom` / `DoctorIntervalTo`
  - `dayID` / `dayName` ← `DayID` / `DayName`
  - `parentID` ← `ParentID` (links a child reservation — e.g. an add-on — back to its parent)
  - `finalAmount` ← `FinalAmount`
  - `type` ← `Type` (free-text; seen values in code: `Examination`, `Consultation`, `Addons`, `Return` — see `ReservationType` class, `clinical_provider.dart:2177`)
  - `active` ← `Active` (bool)
  - `parentSalesOfferID` / `childReservationID` / `childSalesOfferID` ← matching PascalCase keys (note: `ChildSalesofferID` has lowercase `o` in "offer")
  - `paymentMethodId` / `paymentMethodName` ← `paymentMethodId` / `paymentMethodName` (**lowercase first letter**, confirmed as-is, inconsistent with the rest of this model)
  - `childsDataList: [ChildList]` ← `ChildsList`
  - `isSelected: bool` — **not parsed from JSON**, always set to `false` on parse; this is purely a client-side UI selection flag (used by the move-reservations multi-select screen).
- `ChildList { id: String ("ID"), type: String ("Type") }`

### `nationality_id__ddl_model.dart` — used by `getNationalityId`

- `NationalityIDModel { nationality: [Nationality] ("DDLList"), errors, result }`
- `Nationality { nationalityId: String ("ID"), nationalityName: String ("Name") }`

### `pos_number_ddl_model.dart` — used by `getPOSNumber`

- `PosNumberDdlModel { result, errors, data: [POSList] ("Data") }`
- `POSList { name: String ("Name"), id: String ("ID") }`

### `get_all_medical_daily_treasury_balance_model.dart` — used by `getAllMedicalDailyTreasuryBalance` / `getAllDailyTreasuryBalanceForPOS`

- `AllMedicalDailyTreasuryBalanceModel { result, errors, dailyTreasury: [DailyTreasury] ("Data"), paginationHeader, differenceSum: String ("SumDifference") }`

### `last_medical_daily_treasury_balance_model.dart` — used by `getLastMedicalDailyTreasuryBalance` / `getLastMedicalDailyTreasuryBalanceForPOS`, and defines the shared `DailyTreasury` entity

- `LastMedicalDailyTreasuryBalanceModel { result, errors, dailyTreasury: DailyTreasury ("Data", single object not a list) }`
- `DailyTreasury` — the **Treasury record** entity:
  - `id` ← `Id`
  - `openingBalance` / `closingBalance` ← `OpeningBalance` / `ClosingBalance`
  - `totalReceipts` ← `TotalReceipts`
  - `reservationAmount` ← `ReservationAmount`
  - `difference` ← `Difference`
  - `isOpeningBalance: bool` ← `IsOpeningBalance` (true while the treasury is still open / before closing)
  - `createdBy` / `createdByName` ← `CreatedBy` / `CreatedByName`
  - `creationDate` ← `CreationDate`
  - `closingDate` ← `ClosingDate`
  - `modifiedBy` / `modifiedByName` ← `ModifiedBy` / `ModifiedByName`
  - `receivedFrom` / `receivedFromName` ← `ReceivedFrom` / `ReceivedFromName`
  - `posNumberId` / `posNumberName` ← `PosNumberId` / `PosNumberName`
  - `storeId` ← `StoreId`
  - `totalForAllClients` ← `totalForAllClients` (**lowercase first letter**, confirmed as-is)

## Shared/generic models used by this module

- `lib/DataAccessLayer/model/errors_model.dart` — `ErrorsModel { errorCode: String ("ErrorCode"), errorMsg: String ("ErrorMSG") }`. Note the non-standard `ErrorMSG` casing (all-caps "MSG").
- `lib/DataAccessLayer/model/pagination.dart` — `PaginationHeader { currentPage, itemsPerPage, totalItems, totalPages }` (all `int`, no null-fallback in `fromJson` — if the backend omits a field here it will throw, unlike almost every other model in this app).
- `lib/DataAccessLayer/model/post_response_model.dart` — `PostResponseModel { result: bool ("Result" or lowercase "result"), errors: [ErrorsModel], id: String ("ID"), message: String ("Message") }`. Generic envelope for every write (`POST`) endpoint in this module.

## Local-only (non-API) model used inside the booking flow

- `ReservationType` (`clinical_provider.dart:2177`) — not parsed from any API, just string
  constants used client-side to tag what a reservation is for: `examination = 'Examination'`,
  `consultation = 'Consultation'`, `addons = 'Addons'`, `returnType = 'Return'`.
- `ResMovement` (`clinical_provider.dart:2184`) — local helper `{ id, serial }` used only inside
  `adjustAndConvertSerials()` while recomputing serials during a reservation move; never sent/received
  as-is over the API.

## Shared reporting-dashboard models (`lib/DataAccessLayer/model/internalTicket/`)

> Used by the "ExtClinics" ticket dashboard, which is shared code with the `internalTicket`
> module (same models, same provider, differentiated only by an `OfferType` request header — see
> API_DOCUMENTATION.md).

- `internal_ticket_dashboard_header.dart`:
  - `MedicalDashboardHeaderModel { errors, result, data: HeaderData ("Data") }`
  - `HeaderData { day, month, year, duration: DataOfData }` ← `Day, Month, Year, Duration`
  - `DataOfData { count: String ("Count"), sum: String ("Sum") }`
- `top_doctor_model.dart`:
  - `TopDoctorsModel { errors, result, data: [TopDoctorsData] ("Data") }` — **no null-fallbacks** in this `fromJson` (direct `json["Result"]`, `(json["Data"] as List)`), so a malformed/empty response here would throw rather than degrade gracefully, unlike most other models in the module.
  - `TopDoctorsData { name, count, sum, image: String }` ← `Name, Count, Sum, Img`
- `internal_tickets_by_departments.dart`:
  - `MedicalOffersByDepartmentsModel { result, errors, data: MedicalOffersByDepartmentsData }`
  - `MedicalOffersByDepartmentsData { internalTicketDepartmentList: [MedicalOfferDepartmentList] ("InternalTicketDepartmentList") }`
  - `MedicalOfferDepartmentList { name, count, sum, groupedById, doctorsOfDepartmentList: [DoctorOfDepartmentData] }` ← `Name, Count, Sum, GroupedById, DoctorsOfDepartmentList`
  - `DoctorOfDepartmentData { doctorName, doctorId, doctorImg, totalSum, ticketsCount, patientsCount }` ← `DoctorName, DoctorId, DoctorImg, TotalSum, TicketsCount, PatientsCount`

## Entity relationship summary (derived only from the model/field evidence above)

```
Room (RoomData)
  └─1─*→ Schedule slot (ScheduleByRoom / DoctorSchedule / DoctorScheduleDTO — three near-duplicate
          shapes returned by three different endpoints for the same underlying "doctor works in
          this room, this weekday, this time range, from date X to date Y" concept)
          ├─ belongs to a Doctor (by doctorID/doctorName, no separate Doctor entity/endpoint beyond
          │  the name string — "Doctor" as a first-class entity with its own CRUD was not found in
          │  this module; doctor creation (`createDoctorUser`) lives under a generic "User" concept)
          ├─ belongs to a Speciality (specialityID/specialityName — via DDL, no dedicated CRUD found
          │  here beyond the read-only dropdown)
          ├─ has a PercentageType (percentageTypeId/percentageTypeName — DDL only)
          ├─ has a WeekDay (weekdayId/weekdayName — DDL only)
          ├─ has a DoctorStatus (doctorStatusId/doctorStatusName — DDL only, "Active"/etc.)
          └─1─*→ Reservation (MedicalReservationDataList), linked via doctorScheduleId
                  ├─ belongs to a Patient (patientId/patientName — created via addClientPatientInfo,
                  │  which itself references a Nationality DDL)
                  ├─ has a Serial (per-day queue number, uniqueness enforced client-side by
                  │  cross-checking GetListOfSerialReservedModel, not by a DB constraint we can see)
                  ├─ optionally has ChildList entries (child reservations, e.g. add-on items)
                  │  and a ParentID (back-reference)
                  └─ optionally references a PaymentMethod (paymentMethodId/Name — no DDL/endpoint
                     for this found in the module; values are presumably hard-coded in the UI)

Treasury (DailyTreasury)
  ├─ belongs to a POS number (posNumberId/posNumberName — DDL via getPOSNumber)
  ├─ isOpeningBalance distinguishes an "open" record from a "closed" one (same shape reused for both)
  └─ not directly linked to Reservation in any model field seen — the relationship is implied only
     by business flow (reservations require an open treasury before they can be booked — see
     BUSINESS_LOGIC.md), not by a foreign key in the data itself.
```

## Summary / uncertainties

- **13 model files** fully documented field-by-field, plus the 3 shared "ExtClinics" reporting
  models and the generic `ErrorsModel`/`PaginationHeader`/`PostResponseModel` envelopes — **~16
  files, ~40 classes** total.
- Three **near-duplicate "doctor schedule" shapes** exist (`DoctorScheduleDTO`, `ScheduleByRoom`,
  `DoctorSchedule`) returned by three different list endpoints for what looks like the same
  underlying entity — the backend does not appear to have one canonical "Schedule" DTO reused
  everywhere. Worth collapsing into one entity in the new project's data layer, but confirm with
  backend owners first since the field sets aren't 100% identical (e.g. only `DoctorSchedule` has
  `roomName`).
- `AllRoomsData` (from `getAllRoomsListForDoctorSchedule`) looks unused by any traced screen —
  confirm before dropping it from the rebuild.
- No dedicated "Doctor" or "Specialty" or "PaymentMethod" entity/endpoint exists independently of
  the DDL/dropdown and schedule-row contexts — if the standalone project needs to manage doctors or
  specialties as first-class records, that's new backend work, not something being extracted.
