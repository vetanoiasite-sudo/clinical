using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

namespace NewGarasClinical.Domain.Services
{
    public class DoctorScheduleService : IDoctorScheduleService
    {
        private readonly IUnitOfWork _unitOfWork;

        public DoctorScheduleService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        // ---------------------------------------------------------------- DDLs

        public DoctorScheduleDdlResponse GetDoctorScheduleStatusDdl() =>
            ToDdlResponse(_unitOfWork.DoctorScheduleStatuses.GetAll().OrderBy(x => x.Id).Select(x => (x.Id, x.Name, x.NameAr)));

        public DoctorScheduleDdlResponse GetSpecialityDdl() =>
            ToDdlResponse(_unitOfWork.Specialities.GetAll().OrderBy(x => x.Id).Select(x => (x.Id, x.Name, x.NameAr)));

        // Egypt's calendar week starts Saturday, not Sunday — Ids are fixed
        // (1=Sunday..7=Saturday, already referenced by saved schedules'
        // WeekDayId, so they can't be renumbered) but the DISPLAY order is
        // remapped here so the picker lists Saturday..Friday.
        public DoctorScheduleDdlResponse GetWeekDaysDdl() =>
            ToDdlResponse(_unitOfWork.WeekDays.GetAll().OrderBy(x => x.Id == 7 ? 0 : x.Id).Select(x => (x.Id, x.Name, x.NameAr)));

        public DoctorScheduleDdlResponse GetPercentageTypeDdl() =>
            ToDdlResponse(_unitOfWork.PercentageTypes.GetAll().OrderBy(x => x.Id).Select(x => (x.Id, x.Name, x.NameAr)));

        /// <summary>Not a real-app endpoint — the real Flutter client picks a
        /// doctor through a generic cross-module user-search widget. This is a
        /// local-only convenience so AddDoctorSchedule has a doctor to pick from.
        /// Name includes the doctor's Arabic name too — this list has no
        /// separate NameAr column, so it's folded into Name itself.</summary>
        public DoctorScheduleDdlResponse GetDoctorsDdl() =>
            ToDdlResponse(_unitOfWork.Users.FindAll(u => u.Active && !u.IsDeleted)
                .Select(u => ((int)u.Id, DoctorDisplayName(u), (string)null)));

        public DoctorScheduleDdlResponse GetPaymentMethodDdl() =>
            // Cash only (Id 2) — card/Visa payments are no longer offered.
            ToDdlResponse(_unitOfWork.PaymentMethods.FindAll(x => x.Id == 2).Select(x => (x.Id, x.Name, (string)null)));

        public DoctorScheduleDdlResponse GetPatientTypeDdl() =>
            ToDdlResponse(_unitOfWork.PatientTypes.GetAll().Select(x => (x.Id, x.Name, (string)null)));

        public DoctorScheduleDdlResponse GetBranchesDdl() =>
            ToDdlResponse(_unitOfWork.Branches.GetAll().Select(x => (x.Id, x.Name, x.NameAr)));

        private static string DoctorDisplayName(Infrastructure.Entities.User u)
        {
            var en = $"{u.FirstName} {u.LastName}".Trim();
            var ar = $"{u.ArFirstName} {u.ArLastName}".Trim();
            return string.IsNullOrWhiteSpace(ar) ? en : $"{en} / {ar}";
        }

        public NationalityListResponse GetNationalities()
        {
            var response = new NationalityListResponse { Result = true };
            response.Data = _unitOfWork.Nationalities.GetAll()
                .Select(n => new NationalityItemVM { Id = n.Id, Nationality1 = n.Nationality1 })
                .ToList();
            return response;
        }

        private static DoctorScheduleDdlResponse ToDdlResponse(IEnumerable<(int Id, string Name, string NameAr)> items)
        {
            return new DoctorScheduleDdlResponse
            {
                Result = true,
                DDLList = items.Select(i => new DdlItem { ID = i.Id.ToString(), Name = i.Name, NameAr = i.NameAr }).ToList(),
            };
        }

        // ---------------------------------------------------------------- Rooms

        public BaseResponseWithDataAndHeader<DoctorRoomListData> GetDoctorRoomList(string searchKey, int? currentPage, int? numberOfItemsPerPage)
        {
            var response = new BaseResponseWithDataAndHeader<DoctorRoomListData> { Data = new DoctorRoomListData() };
            try
            {
                var paged = _unitOfWork.Rooms.FindAllPaging(
                    r => string.IsNullOrEmpty(searchKey) || r.Name.Contains(searchKey),
                    currentPage, numberOfItemsPerPage);
                var specialtyNames = _unitOfWork.Specialities.GetAll().ToDictionary(s => s.Id, s => s);

                response.Result = true;
                response.Data.DoctorRoomsList = paged.Select(r => new RoomDdlItemVM {
                    Id = r.Id, Name = r.Name, Active = r.Active, SpecialityId = r.SpecialityId,
                    SpecialityName = r.SpecialityId.HasValue && specialtyNames.TryGetValue(r.SpecialityId.Value, out var n) ? n.Name : null,
                    SpecialityNameAr = r.SpecialityId.HasValue && specialtyNames.TryGetValue(r.SpecialityId.Value, out n) ? n.NameAr : null,
                }).ToList();
                response.PaginationHeader = new PaginationHeader
                {
                    CurrentPage = paged.CurrentPage,
                    ItemsPerPage = paged.PageSize,
                    TotalItems = paged.TotalCount,
                    TotalPages = paged.TotalPages,
                };
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public PostResponseModel AddRoom(AddRoomRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                if (string.IsNullOrWhiteSpace(request.Name))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Name is required" });
                    return response;
                }

                var room = new Room { Name = request.Name.Trim(), Active = true, SpecialityId = request.SpecialityId };
                _unitOfWork.Rooms.Add(room);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = room.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public PostResponseModel UpdateRoom(UpdateRoomRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                var room = _unitOfWork.Rooms.GetById(request.Id);
                if (room == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Room not found" });
                    return response;
                }

                room.Name = request.Name?.Trim();
                room.Active = request.Active;
                room.SpecialityId = request.SpecialityId;
                _unitOfWork.Rooms.Update(room);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = room.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        /// <summary>Soft-delete only (Active=false) — a room any schedule still
        /// references can't be hard-deleted anyway (FK Restrict on
        /// DoctorSchedule.RoomId). Not a confirmed real endpoint.</summary>
        public PostResponseModel DeleteRoom(int id)
        {
            var response = new PostResponseModel();
            try
            {
                var room = _unitOfWork.Rooms.GetById(id);
                if (room == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Room not found" });
                    return response;
                }

                room.Active = false;
                _unitOfWork.Rooms.Update(room);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = room.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        // ---------------------------------------------------------------- Doctor schedule (by room, for a given day)

        public BaseResponseWithDataAndHeader<DoctorScheduleByRoomData> GetDoctorScheduleByRoom(string day, int? currentPage, int? numberOfItemsPerPage, string searchKey)
        {
            var response = new BaseResponseWithDataAndHeader<DoctorScheduleByRoomData> { Data = new DoctorScheduleByRoomData() };
            try
            {
                if (!DateTime.TryParse(day, out var targetDay))
                {
                    targetDay = DateTime.Today;
                }
                // .NET DayOfWeek: Sunday = 0 .. Saturday = 6; our seeded WeekDay
                // table uses Sunday = 1 .. Saturday = 7, so +1.
                var weekDayId = (int)targetDay.DayOfWeek + 1;
                var inactiveId = _unitOfWork.DoctorScheduleStatuses.Find(s => s.Name == "Inactive")?.Id;

                // Bug fixed here: a deactivated room (Active=false, same
                // soft-delete used everywhere else) still showed up as an
                // empty row on this grid forever — deactivating a room never
                // actually removed it from the schedule screen.
                var roomsPaged = _unitOfWork.Rooms.FindAllPaging(
                    r => r.Active && (string.IsNullOrEmpty(searchKey) || r.Name.Contains(searchKey)),
                    currentPage, numberOfItemsPerPage);

                var roomIds = roomsPaged.Select(r => r.Id).ToList();
                // Bug fixed here: this never excluded soft-deleted (Inactive)
                // schedules, so a deleted schedule kept showing up in the
                // room view forever — same root cause as the FindScheduleConflict fix.
                var schedules = _unitOfWork.DoctorSchedules.FindAll(s =>
                    roomIds.Contains(s.RoomId) &&
                    s.WeekDayId == weekDayId &&
                    s.StartDate.Date <= targetDay.Date &&
                    (s.EndDate == null || s.EndDate.Value.Date >= targetDay.Date) &&
                    s.StatusId != inactiveId)
                    .ToList();

                var doctorIds = schedules.Select(s => s.DoctorId).Distinct().ToList();
                var doctors = _unitOfWork.Users.FindAll(u => doctorIds.Contains(u.Id)).ToDictionary(u => u.Id, u => u);
                var specialities = _unitOfWork.Specialities.GetAll().ToDictionary(s => s.Id, s => s);
                var weekDays = _unitOfWork.WeekDays.GetAll().ToDictionary(w => w.Id, w => w.Name);
                var percentageTypes = _unitOfWork.PercentageTypes.GetAll().ToDictionary(p => p.Id, p => p.Name);
                var statuses = _unitOfWork.DoctorScheduleStatuses.GetAll().ToDictionary(s => s.Id, s => s.Name);

                response.Result = true;
                response.Data.Rooms = roomsPaged.Select(r => new RoomWithSchedulesVM
                {
                    Id = r.Id.ToString(),
                    Name = r.Name,
                    Schedules = schedules.Where(s => s.RoomId == r.Id).Select(s => new ScheduleByRoomVM
                    {
                        Id = s.Id.ToString(),
                        DoctorId = s.DoctorId.ToString(),
                        DoctorName = doctors.TryGetValue(s.DoctorId, out var doc) ? $"{doc.FirstName} {doc.LastName}".Trim() : "",
                        SpecialityId = s.SpecialityId?.ToString() ?? "",
                        SpecialityName = s.SpecialityId.HasValue && specialities.TryGetValue(s.SpecialityId.Value, out var spec) ? spec.Name : "",
                        SpecialityNameAr = s.SpecialityId.HasValue && specialities.TryGetValue(s.SpecialityId.Value, out spec) ? spec.NameAr : "",
                        Capacity = s.Capacity.ToString(),
                        ExaminationPrice = s.ExaminationPrice.ToString("0.##"),
                        consultationPrice = s.ConsultationPrice.ToString("0.##"),
                        IntervalFrom = s.IntervalFrom,
                        IntervalTo = s.IntervalTo,
                        StartDate = s.StartDate.ToString("yyyy-MM-dd"),
                        EndDate = s.EndDate?.ToString("yyyy-MM-dd") ?? "",
                        WeekdayId = s.WeekDayId?.ToString() ?? "",
                        WeekdayName = s.WeekDayId.HasValue && weekDays.TryGetValue(s.WeekDayId.Value, out var wd) ? wd : "",
                        PercentageTypeId = s.PercentageTypeId?.ToString() ?? "",
                        PercentageTypeName = s.PercentageTypeId.HasValue && percentageTypes.TryGetValue(s.PercentageTypeId.Value, out var pt) ? pt : "",
                        DoctorStatusId = s.StatusId?.ToString() ?? "",
                        DoctorStatusName = s.StatusId.HasValue && statuses.TryGetValue(s.StatusId.Value, out var st) ? st : "",
                        HoldQuantity = s.HoldQuantity?.ToString() ?? "0",
                    }).ToList(),
                }).ToList();

                response.PaginationHeader = new PaginationHeader
                {
                    CurrentPage = roomsPaged.CurrentPage,
                    ItemsPerPage = roomsPaged.PageSize,
                    TotalItems = roomsPaged.TotalCount,
                    TotalPages = roomsPaged.TotalPages,
                };
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<DoctorScheduleByDoctorData> GetDoctorScheduleGroupedByDoctor(string dayDate, int? specialtyId, string searchKey)
        {
            var response = new BaseResponseWithData<DoctorScheduleByDoctorData> { Data = new DoctorScheduleByDoctorData() };
            try
            {
                if (!DateTime.TryParse(dayDate, out var targetDay)) targetDay = DateTime.Today;
                var weekDayId = (int)targetDay.DayOfWeek + 1;
                var inactiveId = _unitOfWork.DoctorScheduleStatuses.Find(s => s.Name == "Inactive")?.Id;

                // Same bug and fix as GetDoctorScheduleByRoom: a soft-deleted
                // schedule was still rendered in this doctor row, and could
                // visually overlap a later schedule that reused its room/time.
                var schedules = _unitOfWork.DoctorSchedules.FindAll(s =>
                    s.WeekDayId == weekDayId &&
                    s.StartDate.Date <= targetDay.Date &&
                    (s.EndDate == null || s.EndDate.Value.Date >= targetDay.Date) &&
                    (!specialtyId.HasValue || s.SpecialityId == specialtyId) &&
                    s.StatusId != inactiveId)
                    .ToList();

                var doctors = _unitOfWork.Users.GetAll().ToDictionary(u => u.Id, u => u);
                var rooms = _unitOfWork.Rooms.GetAll().ToDictionary(r => r.Id, r => r.Name);
                var specialities = _unitOfWork.Specialities.GetAll().ToDictionary(s => s.Id, s => s);
                var weekDays = _unitOfWork.WeekDays.GetAll().ToDictionary(w => w.Id, w => w.Name);
                var percentageTypes = _unitOfWork.PercentageTypes.GetAll().ToDictionary(p => p.Id, p => p.Name);
                var statuses = _unitOfWork.DoctorScheduleStatuses.GetAll().ToDictionary(s => s.Id, s => s.Name);

                var groups = schedules
                    .Where(s => doctors.ContainsKey(s.DoctorId))
                    .GroupBy(s => s.DoctorId)
                    .Select(g =>
                    {
                        var doctorName = $"{doctors[g.Key].FirstName} {doctors[g.Key].LastName}".Trim();
                        return new DoctorGroupVM
                        {
                            DoctorName = doctorName,
                            DoctorScheduleList = g
                                .Where(s => string.IsNullOrEmpty(searchKey) || doctorName.Contains(searchKey))
                                .Select(s =>
                                {
                                    var statusName = s.StatusId.HasValue && statuses.TryGetValue(s.StatusId.Value, out var st) ? st : "";
                                    return new ScheduleByDoctorVM
                                    {
                                        ID = s.Id.ToString(),
                                        DoctorID = s.DoctorId.ToString(),
                                        DoctorName = doctorName,
                                        SpecialityID = s.SpecialityId?.ToString() ?? "",
                                        SpecialityName = s.SpecialityId.HasValue && specialities.TryGetValue(s.SpecialityId.Value, out var spec) ? spec.Name : "",
                                        SpecialityNameAr = s.SpecialityId.HasValue && specialities.TryGetValue(s.SpecialityId.Value, out spec) ? spec.NameAr : "",
                                        StatusID = s.StatusId?.ToString() ?? "",
                                        StatusName = statusName,
                                        DoctorStatusId = s.StatusId?.ToString() ?? "",
                                        DoctorStatusName = statusName,
                                        RoomId = s.RoomId.ToString(),
                                        RoomName = rooms.TryGetValue(s.RoomId, out var roomName) ? roomName : "",
                                        WeekDayID = s.WeekDayId?.ToString() ?? "",
                                        WeekDayName = s.WeekDayId.HasValue && weekDays.TryGetValue(s.WeekDayId.Value, out var wd) ? wd : "",
                                        HoldQuantity = s.HoldQuantity?.ToString() ?? "0",
                                        Capacity = s.Capacity.ToString(),
                                        ExaminationPrice = s.ExaminationPrice.ToString("0.##"),
                                        ConsultationPrice = s.ConsultationPrice.ToString("0.##"),
                                        PercentageTypeID = s.PercentageTypeId?.ToString() ?? "",
                                        PercentageTypeName = s.PercentageTypeId.HasValue && percentageTypes.TryGetValue(s.PercentageTypeId.Value, out var pt) ? pt : "",
                                        IntervalFrom = s.IntervalFrom,
                                        IntervalTo = s.IntervalTo,
                                        StartDate = s.StartDate.ToString("yyyy-MM-dd"),
                                        EndDate = s.EndDate?.ToString("yyyy-MM-dd") ?? "",
                                    };
                                }).ToList(),
                        };
                    })
                    .Where(g => g.DoctorScheduleList.Count > 0)
                    .ToList();

                response.Result = true;
                response.Data.DoctorList = groups;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<FlatScheduleData> GetDoctorScheduleFlat(string dayDate, int? specialtyId, long? doctorId)
        {
            var response = new BaseResponseWithData<FlatScheduleData> { Data = new FlatScheduleData() };
            try
            {
                var doctors = _unitOfWork.Users.GetAll().ToDictionary(u => u.Id, u => u);
                var rooms = _unitOfWork.Rooms.GetAll().ToDictionary(r => r.Id, r => r.Name);
                var specialities = _unitOfWork.Specialities.GetAll().ToDictionary(s => s.Id, s => s);
                var weekDays = _unitOfWork.WeekDays.GetAll().ToDictionary(w => w.Id, w => w.Name);
                var percentageTypes = _unitOfWork.PercentageTypes.GetAll().ToDictionary(p => p.Id, p => p.Name);
                var statuses = _unitOfWork.DoctorScheduleStatuses.GetAll().ToDictionary(s => s.Id, s => s.Name);

                int? weekDayId = null;
                if (DateTime.TryParse(dayDate, out var day)) weekDayId = (int)day.DayOfWeek + 1;
                var inactiveId = _unitOfWork.DoctorScheduleStatuses.Find(s => s.Name == "Inactive")?.Id;

                var schedules = _unitOfWork.DoctorSchedules.FindAll(s =>
                    (!weekDayId.HasValue || s.WeekDayId == weekDayId) &&
                    (!specialtyId.HasValue || s.SpecialityId == specialtyId) &&
                    (!doctorId.HasValue || s.DoctorId == doctorId) &&
                    s.StatusId != inactiveId)
                    .Where(s => doctors.ContainsKey(s.DoctorId))
                    .ToList();

                response.Result = true;
                response.Data.DoctorScheduleDTO = schedules.Select(s =>
                {
                    var statusName = s.StatusId.HasValue && statuses.TryGetValue(s.StatusId.Value, out var st) ? st : "";
                    return new FlatScheduleVM
                    {
                        ID = s.Id.ToString(),
                        DoctorID = s.DoctorId.ToString(),
                        DoctorName = $"{doctors[s.DoctorId].FirstName} {doctors[s.DoctorId].LastName}".Trim(),
                        Capacity = s.Capacity.ToString(),
                        IntervalFrom = s.IntervalFrom,
                        IntervalTo = s.IntervalTo,
                        ConsultationPrice = s.ConsultationPrice.ToString("0.##"),
                        StatusID = s.StatusId?.ToString() ?? "",
                        StatusName = statusName,
                        StartDate = s.StartDate.ToString("yyyy-MM-dd"),
                        EndDate = s.EndDate?.ToString("yyyy-MM-dd") ?? "",
                        RoomId = s.RoomId.ToString(),
                        PercentageTypeID = s.PercentageTypeId?.ToString() ?? "",
                        PercentageTypeName = s.PercentageTypeId.HasValue && percentageTypes.TryGetValue(s.PercentageTypeId.Value, out var pt) ? pt : "",
                        ExaminationPrice = s.ExaminationPrice.ToString("0.##"),
                        SpecialityID = s.SpecialityId?.ToString() ?? "",
                        SpecialityName = s.SpecialityId.HasValue && specialities.TryGetValue(s.SpecialityId.Value, out var spec) ? spec.Name : "",
                        SpecialityNameAr = s.SpecialityId.HasValue && specialities.TryGetValue(s.SpecialityId.Value, out spec) ? spec.NameAr : "",
                        WeekDayID = s.WeekDayId?.ToString() ?? "",
                        WeekDayName = s.WeekDayId.HasValue && weekDays.TryGetValue(s.WeekDayId.Value, out var wd) ? wd : "",
                        HoldQuantity = s.HoldQuantity?.ToString() ?? "0",
                    };
                }).ToList();
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<List<WeekScheduleRowVM>> GetDoctorSchedulePerWeek(DateTime? dateFrom, DateTime? dateTo, int? specialtyId, long? doctorId, int? branchId)
        {
            var response = new BaseResponseWithData<List<WeekScheduleRowVM>> { Data = new List<WeekScheduleRowVM>() };
            try
            {
                var from = (dateFrom ?? DateTime.Today).Date;
                var to = (dateTo ?? from.AddDays(6)).Date;

                var doctors = _unitOfWork.Users.GetAll().ToDictionary(u => u.Id, u => u);
                var specialities = _unitOfWork.Specialities.GetAll().ToDictionary(s => s.Id, s => s);
                var branches = _unitOfWork.Branches.GetAll().ToDictionary(b => b.Id, b => b.Name);
                var inactiveId = _unitOfWork.DoctorScheduleStatuses.Find(s => s.Name == "Inactive")?.Id;

                var schedules = _unitOfWork.DoctorSchedules.FindAll(s =>
                    (!specialtyId.HasValue || s.SpecialityId == specialtyId) &&
                    (!doctorId.HasValue || s.DoctorId == doctorId) &&
                    (!branchId.HasValue || s.BranchId == branchId) &&
                    s.StatusId != inactiveId)
                    .Where(s => doctors.ContainsKey(s.DoctorId))
                    .ToList();

                var days = Enumerable.Range(0, (to - from).Days + 1).Select(i => from.AddDays(i)).ToList();

                response.Result = true;
                response.Data = schedules
                    .GroupBy(s => new { s.DoctorId, s.SpecialityId })
                    .Select(g => new WeekScheduleRowVM
                    {
                        DoctorName = $"{doctors[g.Key.DoctorId].FirstName} {doctors[g.Key.DoctorId].LastName}".Trim(),
                        DoctorSpecialityID = g.Key.SpecialityId?.ToString() ?? "",
                        DoctorSpecialityName = g.Key.SpecialityId.HasValue && specialities.TryGetValue(g.Key.SpecialityId.Value, out var spec) ? spec.Name : "",
                        DoctorSpecialityNameAr = g.Key.SpecialityId.HasValue && specialities.TryGetValue(g.Key.SpecialityId.Value, out spec) ? spec.NameAr : "",
                        schedulaDaysList = days.Select(day =>
                        {
                            var weekDayId = (int)day.DayOfWeek + 1;
                            return new WeekScheduleDayVM
                            {
                                DayDate = day.ToString("yyyy-MM-dd"),
                                ScheduleList = g.Where(s => s.WeekDayId == weekDayId && s.StartDate.Date <= day && (s.EndDate == null || s.EndDate.Value.Date >= day))
                                    .Select(s => new WeekScheduleSlotVM
                                    {
                                        ID = s.Id.ToString(),
                                        DateFrom = day.ToString("yyyy-MM-dd"),
                                        DateTo = day.ToString("yyyy-MM-dd"),
                                        IntervalFrom = s.IntervalFrom,
                                        IntervalTo = s.IntervalTo,
                                        Capacity = s.Capacity.ToString(),
                                        WeekDayID = s.WeekDayId?.ToString() ?? "",
                                        DayName = day.DayOfWeek.ToString(),
                                        BranchID = s.BranchId?.ToString() ?? "",
                                        BranchName = s.BranchId.HasValue && branches.TryGetValue(s.BranchId.Value, out var bn) ? bn : "",
                                    }).ToList(),
                            };
                        }).ToList(),
                    }).ToList();
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public PostResponseModel AddDoctorSchedule(AddDoctorScheduleRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                if (!_unitOfWork.Rooms.Any(r => r.Id == request.RoomId))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Room not found" });
                    return response;
                }
                if (!_unitOfWork.Users.Any(u => u.Id == request.DoctorID))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Doctor not found" });
                    return response;
                }

                var conflict = FindScheduleConflict(
                    doctorId: request.DoctorID, roomId: request.RoomId, weekDayId: request.WeekDayID,
                    startDate: request.StartDate, endDate: request.EndDate,
                    intervalFrom: request.IntervalFrom, intervalTo: request.IntervalTo, excludeScheduleId: null);
                if (conflict != null)
                {
                    response.Result = false;
                    response.Errors.Add(conflict);
                    return response;
                }

                var schedule = new DoctorSchedule
                {
                    DoctorId = request.DoctorID,
                    RoomId = request.RoomId,
                    SpecialityId = request.TeamID,
                    WeekDayId = request.WeekDayID,
                    PercentageTypeId = request.PercentageTypeID,
                    StatusId = request.StatusID,
                    Capacity = request.Capacity,
                    ExaminationPrice = request.ExaminationPrice,
                    ConsultationPrice = request.ConsultationPrice,
                    IntervalFrom = request.IntervalFrom,
                    IntervalTo = request.IntervalTo,
                    StartDate = request.StartDate,
                    EndDate = request.EndDate,
                    HoldQuantity = request.HoldQuantity,
                    Period = request.Period,
                    BranchId = request.BranchID,
                };
                _unitOfWork.DoctorSchedules.Add(schedule);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = schedule.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public PostResponseModel EditDoctorSchedule(EditDoctorScheduleRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                var schedule = _unitOfWork.DoctorSchedules.GetById(request.ID);
                if (schedule == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Schedule not found" });
                    return response;
                }

                var conflict = FindScheduleConflict(
                    doctorId: schedule.DoctorId, roomId: request.RoomId, weekDayId: request.WeekDayID,
                    startDate: schedule.StartDate, endDate: request.EndDate,
                    intervalFrom: request.IntervalFrom, intervalTo: request.IntervalTo, excludeScheduleId: schedule.Id);
                if (conflict != null)
                {
                    response.Result = false;
                    response.Errors.Add(conflict);
                    return response;
                }

                schedule.RoomId = request.RoomId;
                schedule.WeekDayId = request.WeekDayID;
                schedule.PercentageTypeId = request.PercentageTypeID;
                schedule.StatusId = request.StatusID;
                schedule.Capacity = request.Capacity;
                schedule.ExaminationPrice = request.ExaminationPrice;
                schedule.ConsultationPrice = request.ConsultationPrice;
                schedule.IntervalFrom = request.IntervalFrom;
                schedule.IntervalTo = request.IntervalTo;
                schedule.EndDate = request.EndDate;
                schedule.HoldQuantity = request.HoldQuantity;
                _unitOfWork.DoctorSchedules.Update(schedule);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = schedule.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        /// <summary>Not a confirmed real endpoint — deactivates the schedule
        /// (StatusId -> Inactive) instead of a hard delete, consistent with
        /// how every other "status" lookup in this slice already works, and
        /// because a hard delete would violate the FK Restrict on any
        /// MedicalReservation that already points at this schedule.</summary>
        public PostResponseModel DeleteDoctorSchedule(long id)
        {
            var response = new PostResponseModel();
            try
            {
                var schedule = _unitOfWork.DoctorSchedules.GetById(id);
                if (schedule == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Schedule not found" });
                    return response;
                }

                var inactive = _unitOfWork.DoctorScheduleStatuses.Find(s => s.Name == "Inactive");
                schedule.StatusId = inactive?.Id ?? schedule.StatusId;
                _unitOfWork.DoctorSchedules.Update(schedule);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = schedule.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        /// <summary>Two business rules, enforced for both Add and Edit: the
        /// same doctor can't have two overlapping schedules (double-booked),
        /// and the same room can't be given to two different doctors at an
        /// overlapping time. "Overlap" = same weekday, overlapping date
        /// range (open-ended EndDate treated as unbounded), AND overlapping
        /// time interval. Neither rule existed before — there was nothing
        /// stopping either case.</summary>
        private Error FindScheduleConflict(long doctorId, int roomId, int? weekDayId, DateTime startDate, DateTime? endDate, string intervalFrom, string intervalTo, long? excludeScheduleId)
        {
            if (!weekDayId.HasValue) return null;
            var newFrom = TimeSpan.Parse(intervalFrom);
            var newTo = TimeSpan.Parse(intervalTo);

            // Bug fixed here: a schedule soft-deleted via DeleteDoctorSchedule
            // (StatusId -> "Inactive") was still being treated as a live
            // commitment by this check — it blocked new schedules forever,
            // even though the whole point of deleting it was to free up that
            // doctor/room/time again.
            var inactiveId = _unitOfWork.DoctorScheduleStatuses.Find(s => s.Name == "Inactive")?.Id;

            bool Overlaps(DoctorSchedule other)
            {
                if (excludeScheduleId.HasValue && other.Id == excludeScheduleId.Value) return false;
                if (inactiveId.HasValue && other.StatusId == inactiveId) return false;
                if (other.WeekDayId != weekDayId) return false;

                var otherEnd = other.EndDate ?? DateTime.MaxValue;
                var thisEnd = endDate ?? DateTime.MaxValue;
                if (startDate.Date > otherEnd.Date || other.StartDate.Date > thisEnd.Date) return false;

                if (!TimeSpan.TryParse(other.IntervalFrom, out var otherFrom) || !TimeSpan.TryParse(other.IntervalTo, out var otherTo)) return false;
                return newFrom < otherTo && otherFrom < newTo;
            }

            if (_unitOfWork.DoctorSchedules.FindAll(s => s.DoctorId == doctorId).Any(Overlaps))
                return new Error { ErrorCode = "Err10", ErrorMSG = "This doctor already has an overlapping schedule" };

            if (_unitOfWork.DoctorSchedules.FindAll(s => s.RoomId == roomId).Any(Overlaps))
                return new Error { ErrorCode = "Err10", ErrorMSG = "This room already has an overlapping schedule for another doctor" };

            return null;
        }

        // ---------------------------------------------------------------- Doctors

        public PostResponseModel CreateDoctorUser(CreateDoctorUserRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                if (string.IsNullOrWhiteSpace(request.FirstName) || string.IsNullOrWhiteSpace(request.LastName))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "FirstName and LastName are required" });
                    return response;
                }

                // Dedup by mobile — same rule AddClientPatientInfo already
                // applies to patients, now applied here too so a
                // double-submitted "add doctor" form reuses the existing
                // account instead of creating a second one.
                if (!string.IsNullOrWhiteSpace(request.Mobile))
                {
                    var existingDoctor = _unitOfWork.Users.Find(u => !u.IsDeleted && u.Mobile == request.Mobile.Trim());
                    if (existingDoctor != null)
                    {
                        response.Result = true;
                        response.ID = existingDoctor.Id;
                        response.Message = "Existing doctor with this mobile number was reused";
                        return response;
                    }
                }

                var user = new User
                {
                    // A doctor created through this dialog is clinical staff,
                    // never an admin by default — only matters if this account
                    // is ever given login credentials (CreateDoctorUser's own
                    // Email/Password fields), since the User entity's own
                    // default was "clinic_admin".
                    RoleName = "clinic_staff",
                    FirstName = request.FirstName,
                    ArFirstName = request.ARFirstName,
                    MiddleName = request.MiddleName,
                    ArMiddleName = request.ARMiddleName,
                    LastName = request.LastName,
                    ArLastName = request.ARLastName,
                    Email = request.Email,
                    Mobile = request.Mobile?.Trim(),
                    Active = request.Active ?? true,
                    // File storage is out of scope for this slice — only the
                    // uploaded file's name is kept, not its bytes.
                    Photo = request.Photo?.FileName,
                    Gender = request.Gender,
                    DateOfBirth = request.DateOfBirth,
                    LandLine = request.LandLine,
                    NationalityId = request.NationalityId,
                    BranchId = request.BranchID,
                    DepartmentId = request.DepartmentID,
                    TeamId = request.TeamId,
                    JobTitleId = request.JobTitleID,
                    SpecialityId = request.SpecialityId,
                    PercentageTypeId = request.PercentageTypeId,
                    IsDeleted = request.IsDeleted ?? false,
                    Password = string.IsNullOrEmpty(request.Password)
                        ? null
                        : NewGarasClinical.Infrastructure.Helper.Encrypt_Decrypt.Encrypt(request.Password, NewGarasClinical.Infrastructure.Helper.AppConstants.EncryptionKey),
                };
                _unitOfWork.Users.Add(user);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = user.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public PostResponseModel AddEditTeamIndex(AddEditTeamIndexRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                if (string.IsNullOrWhiteSpace(request.Name))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Name is required" });
                    return response;
                }

                var speciality = _unitOfWork.Specialities.Find(s => s.Name == request.Name.Trim());
                if (speciality == null)
                {
                    speciality = new Speciality { Name = request.Name.Trim(), NameAr = request.NameAr?.Trim(), Active = request.active, Description = request.description };
                    _unitOfWork.Specialities.Add(speciality);
                }
                else
                {
                    speciality.NameAr = request.NameAr?.Trim();
                    speciality.Active = request.active;
                    speciality.Description = request.description;
                    _unitOfWork.Specialities.Update(speciality);
                }
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = speciality.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        private static T Fail<T>(T response, Exception ex) where T : BaseResponse
        {
            response.Result = false;
            response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
            return response;
        }
    }
}
