# API Documentation — Clinic Reservation Module (ExtClinics)

> Source app: Garas ERP (Flutter/Dart, web + desktop). All endpoints below are called via
> `lib/DataAccessLayer/http_helper.dart` (`HttpHelper().getData` / `postData` / `postMultipartRequestData`)
> and defined in `lib/DataAccessLayer/end_points_constant.dart`. Base host comes from
> `lib/DataAccessLayer/api_url.dart`.
>
> **Base host (current build):** `testcoreapi.garassolutions.com` (`ApiUrl.apiUrlCoreApiNewPart1`,
> `api_url.dart:19`). This is explicitly commented as the **Test** environment. Commented-out
> alternates in the same file show production is `garascore.garassolutions.com` and other
> deployments exist for "St Mark" and "Pharma" — the API host is swapped by editing this constant
> and rebuilding; there is no runtime environment switcher. **This is a staging/test server, not
> production.**
>
> All URLs are built with `Uri.https(ApiUrl.apiUrlCoreApiNewPart1, '<part2>/<Action>')` — i.e.
> `https://testcoreapi.garassolutions.com<part2>/<Action>`.

## Transport mechanics (confirmed from `http_helper.dart`)

- **GET** (`HttpHelper.getData`, `http_helper.dart:239`): filter/query values are sent as **HTTP
  headers**, not query-string parameters (the provider methods build a `headers` map containing
  things like `DayDate`, `SpecialtyID`, `CurrentPage`, etc., and that whole map is attached as
  request headers). This is an unusual but consistent pattern across the whole module — flag it
  clearly for the rebuild, since a typical REST client would expect query params here.
- **POST** (`HttpHelper.postData`, `http_helper.dart:376`): body is JSON-encoded
  (`json.encode(body)`), `Content-Type: application/json`.
- **Multipart POST** (`HttpHelper.postMultipartRequestData`, `http_helper.dart:457`): used only for
  `createDoctorUser` (file upload for doctor photo).
- **Auth headers**: `CompanyName` and `UserToken` are read from `SharedPreferences`
  (`SharedPrefHelper().getString(key: SharedPrefConst.companyName/userToken)`), set at login
  (sign-in flow is outside this module's scope). For **every GET call** these two headers are
  added unconditionally (`http_helper.dart:263-269`). For **POST/PUT/DELETE**, they're added only
  if the caller passes `addCompanyName: true` / `addToken: true` — in this module every write call
  sets both to `true`, so in practice every write is authenticated the same way as reads.
- **Standard request headers** (always sent): `Accept: application/json`,
  `Content-Type: application/json`, plus the two auth headers above, plus whichever filter headers
  the specific call needs.
- **Response envelope** — every endpoint parses into a model with this consistent shape:
  ```json
  { "Result": bool, "Errors": [ { "ErrorCode": "", "ErrorMSG": "" } ], "Data": <endpoint-specific>, "PaginationHeader": { "CurrentPage": 0, "ItemsPerPage": 0, "TotalItems": 0, "TotalPages": 0 } }
  ```
  `PaginationHeader` is only present on list endpoints. `errors_model.dart` parses
  `ErrorCode`/`ErrorMSG` (note the non-standard casing: `ErrorMSG`, not `ErrorMsg`).
- **Error handling / retry** (`response_helper.dart`, `CheckResponse().checkResponse`):
  - `Result == true && Errors.isEmpty` → success.
  - If any error has code `Err-P1`, `Err-P2`, or `Err-P200` → treated as a **session/auth failure**:
    clears `SharedPreferences` (keeping "remember me" creds if set), force-navigates to the sign-in
    route. GET calls additionally **do not retry** in this case (checked via
    `!result.code.contains("Err-P2")`), everything else retries.
  - Otherwise → shows a red snackbar with the error message and **auto-retries** the same GET call
    up to `numOfTriesApi` times (constant in `constants.dart`, value not inspected here), waiting
    `apiRecallDuration` seconds between tries. POST/PUT/DELETE do **not** auto-retry — they just show
    the snackbar and return the error response.
  - Non-200 HTTP status also triggers the same snackbar + retry path (GET) or snackbar + return
    (write methods).
  - If network check fails or auth token/company name is empty, the user is redirected to sign-in.

## Doctor schedule

| # | Method / Purpose | HTTP | URL | Request | Response model |
|---|---|---|---|---|---|
| 1 | `getDoctorScheduleHandler` — flat list of doctor-schedule rows (used to pick a target schedule when moving reservations) | GET | `/Medical/GetDoctorScheduleList` (`getDoctorScheduleData`, end_points_constant.dart:546) | Headers: `DayDate?`, `SpecialtyID?`, `DoctorID?`, `DateTo?` — **note:** both `dateTo` and `dateFrom` params write to the same header key `'DateTo'` (`clinical_provider.dart:320-322`); `dateFrom` never actually reaches the server under its own key. Likely a bug in the source; flagged as UNCONFIRMED whether intentional. Also `currentPage?`, `numberOfItemsPerPage?`. | `DoctorScheduleModel` → `Data.DoctorScheduleDTO: [DoctorScheduleDTO]`, `PaginationHeader` |
| 2 | `getDoctorScheduleStatus` — status dropdown (Active/Inactive-style) | GET | `/Medical/GetDoctorSchedulestatus` (`getDoctorScheduleStatus`) | No params | `DoctorScheduleDDLModel` → `Data: [DDLList]` |
| 3 | `getDoctorScheduleByRoomHandler` — main weekly grid, grouped by room | GET | `/Medical/DoctorRoom/GetRoomsWithSchedule` (`getDoctorScheduleByRoom`) | Headers: `Day`, `CurrentPage`, `NumberOfItemsPerPage`, `SearchKey?` | `DoctorScheduleByRoomModel` → `Data.Rooms: [RoomData]` (each `RoomData.Schedules: [ScheduleByRoom]`), `PaginationHeader` |
| 4 | `getScheduleTableByWeek` — 7-day table grouped by doctor (used by the external/client-facing weekly ticket table) | GET | `/Medical/GetDoctorSchedulePerWeek` (`getDoctorSchedulePerWeek`) | Headers: `DateFrom?`, `DateTo?`, `SpecialtyID?`, `DoctorID?`, `BranchID?` | `DoctorScheduleByWeekModel` → `Data: [SingleDoctorScheduleData]` (each has `schedulaDaysList: [ScheduleDataModel]` → `ScheduleList: [ScheduleDays]`) |
| 5 | `getDoctorScheduleByDoctorName` — schedule grouped by doctor name | GET | `/Medical/GetDoctorScheduleListGroupedByDoctorName` (`getDoctorScheduleListGroupedByDoctorName`) | Headers: `DayDate`, `SpecialtyID?`, `SearchKey?` (URL-encoded) | `GetDoctorScheduleByDoctorModel` → `Data.DoctorList: [Doctor]` (each `Doctor.DoctorScheduleList: [DoctorSchedule]`) |
| 6 | `getPercentageTypeListForDoctorSchedule` — dropdown | GET | `/Medical/GetPercentageTypeListForDoctorSchedule` | No params | `DoctorScheduleDDLModel` |
| 7 | `getSpecialityListForDoctorSchedule` — dropdown | GET | `/Medical/GetSpecialityListForDoctorSchedule` | Headers: `DoctorID?` | `DoctorScheduleDDLModel` |
| 8 | `getWeekDaysListForDoctorSchedule` — dropdown | GET | `/Medical/GetWeekDaysListForDoctorSchedule` | No params | `DoctorScheduleDDLModel` |
| 9 | `getAllRoomsListForDoctorSchedule` — room dropdown for the add/edit schedule form | GET | `/Medical/DoctorRoom/GetDoctorRoomList` (`getRoomsListForDoctorSchedule`) | Headers: `SearchKey?`, `CurrentPage`, `NumberOfItemsPerPage`, `BranchID` | `DoctorScheduleAllRoomListModel` → `Data.DoctorRoomsList: [AllRoomsData]`. **Note:** the result is stored in `roomsListForDoctorScheduleDDL` but no screen in `clinicalReservation/` was found reading that field directly during this pass — likely dead/unused in the UI, or consumed by a dropdown widget not traced here (UNCONFIRMED). |
| 10 | `addDoctorSchedule` — create a recurring schedule slot | POST | `/Medical/AddDoctorSchedule` | Body: `DoctorID`, `Capacity`, `IntervalFrom`/`IntervalTo` (converted client-side from `hh:mm a` to `HH:mm:ss` before sending), `ConsultationPrice`, `StatusID?`, `StartDate`, `EndDate`, `RoomId`, `PercentageTypeID?`, `ExaminationPrice`, `WeekDayID?`, `TeamID?` (**note:** this key is literally `"TeamID"` even though the Dart param is `specialityId` — `clinical_provider.dart:1359` — likely either a backend naming quirk or a bug; flagged UNCONFIRMED), `HoldQuantity?`, `Period?`, `BranchID?` | `PostResponseModel` |
| 11 | `updateDoctorSchedule` — edit an existing schedule slot | POST | `/Medical/EditDoctorSchedule` (`editDoctorSchedule`) | Body: `ID`, `Capacity`, `IntervalFrom`/`IntervalTo` (same time conversion), `ConsultationPrice`, `StatusID`, `EndDate?`, `RoomId`, `PercentageTypeID`, `ExaminationPrice`, `WeekDayID`, `HoldQuantity` | `PostResponseModel` |

## Rooms

| # | Method | HTTP | URL | Request | Response |
|---|---|---|---|---|---|
| 12 | `addRoom` | POST | `/Medical/DoctorRoom/AddDoctorRoom` (`addRoom`) | Body: `Name` | `PostResponseModel` |
| 13 | `editRoom` | POST | `/Medical/DoctorRoom/UpdateDoctorRoom` (`updateRoom`) | Body: `Id`, `Name`, `Active` | `PostResponseModel` |

## Doctor user creation

| # | Method | HTTP | URL | Request | Response |
|---|---|---|---|---|---|
| 14 | `addDoctorUser` | POST (multipart) | `/Medical/CreateDoctorUser` (`createDoctorUser`) | Multipart fields: `FirstName`, `ARFirstName`, `MiddleName?`, `ARMiddleName?`, `LastName`, `ARLastName`, `Email?`, `Mobile?`, `Active?`, `Photo?` (file), `Gender?`, `DateOfBirth?`, `LandLine?`, `NationalityId?`, `BranchID?`, `DepartmentID?`, `TeamId?`, `JobTitleID?`, `IsDeleted?`, `Password?`, `ConfirmPass?` | `PostResponseModel` |

## Reservations

| # | Method | HTTP | URL | Request | Response |
|---|---|---|---|---|---|
| 15 | `getListOfSerialReserved` — reserved serial numbers for a schedule/day, used to compute the next free serial | GET | `/Medical/GetListOfSerialReserved` | Headers: `DoctorID?`, `DoctorScheduleID?`, `DayDate?`. Called with `deActiveLoader: true` (no loading spinner shown) | `GetListOfSerialReservedModel` → `Data: [int]` (list of already-used serial numbers) |
| 16 | `getMedicalReservationList` — paginated reservation list, many filters | GET | `/Medical/GetMedicalReservationList` | Headers: `DoctorID?`, `Serial?`, `StartDate?`, `EndDate?`, `PatientID?`, `PatientTypeID?`, `SpecialtyID?`, `Room?`, `ParentID?`, `ReservationTyps?`, `DoctorScheduleID?`, `currentPage?`, `numberOfItemsPerPage?` | `GetMedicalReservationListModel` → `Data.MedicalReservationList: [MedicalReservationDataList]` (each may have `ChildsList: [ChildList]`), `PaginationHeader` |
| 17 | `addClientPatientInfo` — register a patient | POST | `/Medical/AddClientPatientInfo` | Body: `ClientName`, `salesPersonID`, `Email`, `ClientMobile`, `IdentityNumber`, `NationalityId`, `Gender`, `BirthDate` | `PostResponseModel` |
| 18 | `addMedicalReservation` — book a normal reservation | POST | `/Medical/AddMedicalReservation` (`addMedicalReservation`) | Body (all conditional except `Active`): `DoctorID`, `Serial`, `ReservationDate`, `PatientID`, `PatientTypeID`, `DoctorScheduleID`, `RoomId`, `Active: true` (always), `PaymentMethodId`, `CardNumber`, `ParentID`, `Type`, `InventoryItemAndCategoryList: [{InventoryItemId, InventoryItemCategoryID, ItemPrice, Quantity}]` (add-ons/consultation items) | `PostResponseModel` |
| 19 | `addParkReservation` — book a "park"/queued reservation (reuses the same endpoint as #18) | POST | `/Medical/AddMedicalReservation` | Same body as #18, **plus** header `NumberOfTickets`, and `PatientTypeID` is hard-coded to `'1'` rather than taking the passed-in value (`clinical_provider.dart:1132`, comment shows the original conditional line left in place but disabled) | `PostResponseModel` |
| 20 | `moveReservationsToAnotherDoctor` — bulk-move every reservation under one schedule to another doctor | POST | `/Medical/MoveReservationsToAnotherDoctor` | Body: `OldDoctoreID` (note the typo "Doctore"), `NewDoctorID`, `From`, `To`, `DoctorScheduleId` | `PostResponseModel` |
| 21 | `moveReservationsToScheduleDoctor` — move a hand-picked set of reservations to a different schedule | POST | `/Medical/MoveReservationListToAnotherSchedule` (`moveReservationListToAnotherSchedule`) | Body: `ReservationsWithSerialList: [{ReservationID, Serial}]`, `OldScheduleID`, `NewScheduleID`, `NewReservationDate` | `PostResponseModel` |

## Dropdowns (DDLs)

| # | Method | HTTP | URL | Request | Response |
|---|---|---|---|---|---|
| 22 | `getNationalityId` | GET | `/DDL/GetNationalityDDL` (`getNationalityDDL`) | No params | `NationalityIDModel` → `nationality: [Nationality]` (parsed from `Data["DDLList"]`) |
| 23 | `getPOSNumber` | GET | `/Medical/GetPosNumberDDL` (`getPosNumberDDL`) | No params | `PosNumberDdlModel` → `Data: [POSList]` |

## Daily treasury

| # | Method | HTTP | URL | Request | Response |
|---|---|---|---|---|---|
| 24 | `addMedicalOpenBalance` — open the clinic's own treasury | POST | `/Medical/AddMedicalOpenBalance` | Body: `PosNumberId`, `OpeningBalance`, `type` | `PostResponseModel` |
| 25 | `addMedicalClosingBalance` — close the clinic's own treasury | POST | `/Medical/AddMedicalClosingBalance` | Body: `ID`, `ClosingBalance` | `PostResponseModel` |
| 26 | `addPosNumber` — register a new POS number | POST | `/Medical/AddPosNumber` | Body: `POSNumber` | `PostResponseModel` |
| 27 | `openTreasureBalanceForPOS` — open a (non-clinic) POS treasury | POST | `/Pos/AddMedicalOpenBalanceForPOS` (`addMedicalOpenBalanceForPOS`) | Body: `PosNumberId`, `OpeningBalance`, `type` | `PostResponseModel` |
| 28 | `closeTreasureBalanceForPOS` — close a POS treasury | POST | `/Pos/AddMedicalClosingBalanceForPOS` (`addMedicalClosingBalanceForPOS`) | Body: `ID`, `ClosingBalance`, `ClientId` | `PostResponseModel` |
| 29 | `editMedicalTreasuryClosingBalance` — edit a previously closed balance | POST | `/Pos/EditMedicalTreasuryClosingBalance` | Body: `ID`, `ClosingBalance`, `ClientId` | `PostResponseModel` |
| 30 | `editDifference` — edit the recorded cash difference on a treasury record | POST | `/Pos/EditMedicalTreasuryBalanceDiffrence` (`editDifferenceOrderPOS`, note the typo "Diffrence" in the actual URL) | Body: `ID`, `Difference` | `PostResponseModel` |
| 31 | `getAllMedicalDailyTreasuryBalance` — paginated treasury history, clinic's own POS | GET | `/Medical/GetAllMedicalDailyTreasuryBalance` | Headers: `IsOpeningBalance?`, `CreatedById?`, `PosNumberId?`, `To?`, `From?`, `Type`, `CurrentPage`, `NumberOfItemsPerPage` | `AllMedicalDailyTreasuryBalanceModel` → `dailyTreasury: [DailyTreasury]` (parsed from `Data`), `PaginationHeader`, `differenceSum` (from `SumDifference`) |
| 32 | `getLastMedicalDailyTreasuryBalance` — latest treasury record, clinic's own POS | GET | `/Medical/GetMedicalDailyTreasuryBalance` (`getLastMedicalDailyTreasuryBalance`) | Headers: `PosNumberId?`, `CreatedById?`, `IsOpeningBalance?`, `Type` | `LastMedicalDailyTreasuryBalanceModel` → `dailyTreasury: DailyTreasury` (single object, from `Data`) |
| 33 | `getLastMedicalDailyTreasuryBalanceForPOS` — latest treasury record, generic POS | GET | `/Pos/GetMedicalDailyTreasuryBalanceForPOS` (`getDailyTreasuryBalanceForPOS`) | Same headers as #32 | `LastMedicalDailyTreasuryBalanceModel` |
| 34 | `getAllDailyTreasuryBalanceForPOS` — paginated treasury history, generic POS | GET | `/Pos/GetAllMedicalDailyTreasuryBalanceForPOS` | Headers: `ClientId?`, `IsOpeningBalance?`, `CreatedById?`, `PosNumberId?`, `To?`, `From?`, `Type`, `CurrentPage`, `NumberOfItemsPerPage` | `AllMedicalDailyTreasuryBalanceModel` |
| 35 | `addDoctorTeamId` — add a doctor "team" (used as the specialty/department grouping in `AddDoctorSchedule`'s `TeamID` field — see note on #10) | POST | `/Admin/AddEditTeamIndex` (`addDoctorTeam`) | Body: `DepartmentID`, `Name`, `active`, `description` | `PostResponseModel` |

## Shared reporting dashboard (ExtClinics — also serves the InternalTicket module)

> These live in `InternalTicketProvider` (`lib/Providers/internal_ticket_provider.dart`), **not**
> `ClinicalProvider`, and are reused by the `internalTicket` module via the same widget
> (`SalesOfferDashboardByType`) with a different `OfferType`/`OfferTypeReturn` header value
> (`"InternalTicket"` vs `"ExtClinics"`, see `sales_force_offers_provider.dart:5947-5957`,
> classes `OffersType` / `SalesOfferClassification`). **Extraction risk:** this screen cannot be
> cleanly pulled into a standalone clinic app without either (a) keeping a dependency on this
> shared provider/widget, or (b) duplicating it and hard-coding the `ExtClinics` type.

| # | Method | HTTP | URL | Request | Response |
|---|---|---|---|---|---|
| 36 | `getMedicalDashboardHeader` | GET | `/Medical/GetMedicalDashboard` | Headers: `year`, `OfferType`, `OfferTypeReturn`, `month?`, `day?`, `From?`, `To?` | `MedicalDashboardHeaderModel` → `Data: {Day, Month, Year, Duration}` each `{Count, Sum}` |
| 37 | `getTopDoctor` | GET | `/Medical/GetTopDoctors` | Headers: `OfferType`, `OfferTypeReturn`, `year`, `month?`, `day?`, `CreatorId?`, `From?`, `To?` | `TopDoctorsModel` → `Data: [{Name, Count, Sum, Img}]` |
| 38 | `getMedicalByCategories` | GET | `/Medical/GetMedicalByCategories` | Same headers as #37 | `MedicalOffersByDepartmentsModel` → `Data.InternalTicketDepartmentList: [MedicalOfferDepartmentList]` |
| 39 | `getInternalTicketsByTeams` (UI label: "Doctor's Specialty") | GET | `/Medical/GetMedicalByTeams` | Same headers as #37 | `MedicalOffersByDepartmentsModel` (same shape as #38) |
| 40 | `getInternalTicketsByItemCategories` (UI label: "Diagnosis") | GET | `/Medical/GetMedicalByItemCategories` | Same headers as #37 | `MedicalOffersByDepartmentsModel` |
| 41 | `getMedicalOffersReportExcelHandler` | GET | `/Medical/GetSalesOfferForStoreExcel` (`getInternalTicketReportExcel`) | Headers: `OfferType`, `OfferTypeReturn`, `from`, `to`, `UserId?` | `ExcelModel` — `{Result, Errors, Data}`; `Data` is used as a URL opened in a new browser tab (`WebNavigation().webNavigateToNewTab`), so it's presumably a server-generated file link. Model file not inspected in this pass — field name inferred from usage, mark UNCONFIRMED. |
| 42 | `medicalOffersReportPDFHandler` | GET | `/Medical/GetSalesOfferForStoreForAllUsersPDF` (`getInternalTicketReportPDF`) | Headers: `OfferType`, `OfferTypeReturn`, `FromDate`, `ToDate`, `UserId?` | `ExcelModel` (same as #41) |

### Related but not confirmed as clinic-specific

- `GetSalesOfferListForMedical` (`getSalesOfferListInternalTicket` in `end_points_constant.dart`,
  called from `getOfferInventoryItemsListForMedical` in `internal_ticket_provider.dart:~599`) —
  observed live in a debug network log with `SalesOfferClassifiction: ExtClinics`, so it **is**
  used by this module (likely for an offers/sales-list screen reached from the clinic flow), but
  this pass did not trace which clinic screen calls it. Flagged for follow-up.

## Summary

- **35 distinct endpoints** confirmed in `ClinicalProvider` (clinic-only), **7 more** confirmed in
  the shared `InternalTicketProvider` reporting dashboard (`ExtClinics` path) = **42 total**
  documented above, plus 1 cross-referenced endpoint flagged as needing follow-up.
- Every endpoint's exact URL was resolved to its literal string in `end_points_constant.dart` —
  none were invented.
- Two likely source bugs were flagged inline (duplicate `DateTo` header key in
  `getDoctorScheduleHandler`; hard-coded `PatientTypeID` in `addParkReservation`) — these are
  **existing behavior**, not something to silently "fix" during extraction; call them out to the
  product owner.
