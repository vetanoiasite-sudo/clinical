using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

namespace NewGarasClinical.Domain.Services
{
    /// <summary>Backs the Tickets Dashboard (GetMedicalDashboard/GetTopDoctors/
    /// GetMedicalByCategories/GetMedicalByTeams/GetMedicalByItemCategories) and
    /// the Reports screen. The real backend reuses a totally generic
    /// "SalesOffer"/"InternalTicket" concept from an unrelated module for
    /// these — this slice derives the same shapes straight from
    /// MedicalReservation instead, since that's the data this project
    /// actually owns. Categories and Diagnosis have no real dimension in this
    /// slice's schema (inventory/Addons is explicitly out of scope — see the
    /// project README), so GetMedicalByCategories and GetMedicalByItemCategories
    /// both reuse the SAME speciality breakdown as GetMedicalByTeams; a real
    /// implementation would need its own Category/Diagnosis tables.</summary>
    public class AnalyticsService : IAnalyticsService
    {
        private readonly IUnitOfWork _unitOfWork;

        public AnalyticsService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        private decimal AmountOf(MedicalReservation r, Dictionary<long, DoctorSchedule> schedulesById)
        {
            if (!schedulesById.TryGetValue(r.DoctorScheduleId, out var schedule)) return 0;
            return r.Type switch
            {
                "Examination" => schedule.ExaminationPrice,
                "Consultation" => schedule.ConsultationPrice,
                _ => 0,
            };
        }

        private static (DateTime from, DateTime to) ResolvePeriod(int year, int? month, int? day, DateTime? from, DateTime? to)
        {
            if (from.HasValue && to.HasValue) return (from.Value.Date, to.Value.Date);
            if (day.HasValue && month.HasValue) return (new DateTime(year, month.Value, day.Value), new DateTime(year, month.Value, day.Value));
            if (month.HasValue) return (new DateTime(year, month.Value, 1), new DateTime(year, month.Value, 1).AddMonths(1).AddDays(-1));
            return (new DateTime(year, 1, 1), new DateTime(year, 12, 31));
        }

        public BaseResponseWithData<DashboardHeaderData> GetDashboard(int year, int? month, int? day, DateTime? from, DateTime? to)
        {
            var response = new BaseResponseWithData<DashboardHeaderData> { Data = new DashboardHeaderData() };
            try
            {
                // Bug fixed here: cancelled reservations (Active=false) were
                // still counted into these dashboard totals — cancelling a
                // booking never reduced the ticket count/revenue shown.
                var reservations = _unitOfWork.MedicalReservations.FindAll(r => r.Active).ToList();
                var schedulesById = _unitOfWork.DoctorSchedules.GetAll().ToDictionary(s => s.Id, s => s);

                DashboardCountSum Summarize(DateTime from, DateTime to)
                {
                    var rows = reservations.Where(r => r.ReservationDate.Date >= from.Date && r.ReservationDate.Date <= to.Date).ToList();
                    return new DashboardCountSum { Count = rows.Count, Sum = rows.Sum(r => AmountOf(r, schedulesById)) };
                }

                var today = DateTime.Today;
                response.Result = true;
                response.Data.Day = Summarize(today, today);
                response.Data.Month = Summarize(new DateTime(today.Year, today.Month, 1), today);
                response.Data.Year = Summarize(new DateTime(today.Year, 1, 1), today);
                if (from.HasValue && to.HasValue) response.Data.Duration = Summarize(from.Value, to.Value);
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<List<TopDoctorVM>> GetTopDoctors(int year, int? month, int? day, long? creatorId, DateTime? from, DateTime? to)
        {
            var response = new BaseResponseWithData<List<TopDoctorVM>> { Data = new List<TopDoctorVM>() };
            try
            {
                var (periodFrom, periodTo) = ResolvePeriod(year, month, day, from, to);
                var schedulesById = _unitOfWork.DoctorSchedules.GetAll().ToDictionary(s => s.Id, s => s);
                var doctors = _unitOfWork.Users.GetAll().ToDictionary(u => u.Id, u => u);

                var rows = _unitOfWork.MedicalReservations.FindAll(r => r.Active && r.ReservationDate.Date >= periodFrom.Date && r.ReservationDate.Date <= periodTo.Date);

                response.Result = true;
                response.Data = rows.GroupBy(r => r.DoctorId)
                    .Where(g => doctors.ContainsKey(g.Key))
                    .Select(g => new TopDoctorVM
                    {
                        Name = $"{doctors[g.Key].FirstName} {doctors[g.Key].LastName}".Trim(),
                        Count = g.Count(),
                        Sum = g.Sum(r => AmountOf(r, schedulesById)),
                        Img = doctors[g.Key].Photo,
                    })
                    .OrderByDescending(d => d.Sum)
                    .ToList();
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<DepartmentBreakdownData> GetBySpeciality(int year, int? month, int? day, long? creatorId, DateTime? from, DateTime? to)
        {
            var response = new BaseResponseWithData<DepartmentBreakdownData> { Data = new DepartmentBreakdownData() };
            try
            {
                var (periodFrom, periodTo) = ResolvePeriod(year, month, day, from, to);
                var schedulesById = _unitOfWork.DoctorSchedules.GetAll().ToDictionary(s => s.Id, s => s);
                var doctors = _unitOfWork.Users.GetAll().ToDictionary(u => u.Id, u => u);
                var specialities = _unitOfWork.Specialities.GetAll().ToDictionary(s => s.Id, s => s);

                var rows = _unitOfWork.MedicalReservations.FindAll(r => r.Active && r.ReservationDate.Date >= periodFrom.Date && r.ReservationDate.Date <= periodTo.Date).ToList();

                // Bug fixed here: a speciality with no reservations in the
                // selected period (e.g. a brand-new one with no doctors
                // assigned yet) used to be dropped from this list entirely,
                // since it only ever grouped existing reservation rows.
                // Every active speciality must show up here — with zero
                // count/sum when it has nothing booked — so "Categories"
                // always lists every department, not just the busy ones.
                var rowsBySpeciality = rows
                    .Where(r => schedulesById.ContainsKey(r.DoctorScheduleId) && schedulesById[r.DoctorScheduleId].SpecialityId.HasValue)
                    .GroupBy(r => schedulesById[r.DoctorScheduleId].SpecialityId!.Value)
                    .ToDictionary(g => g.Key, g => g.ToList());

                response.Result = true;
                response.Data.InternalTicketDepartmentList = specialities.Values
                    .Where(s => s.Active)
                    .OrderBy(s => s.Id)
                    .Select(spec =>
                    {
                        var specRows = rowsBySpeciality.TryGetValue(spec.Id, out var list) ? list : new List<MedicalReservation>();
                        return new DepartmentBreakdownVM
                        {
                            Name = spec.Name,
                            NameAr = spec.NameAr,
                            Count = specRows.Count,
                            Sum = specRows.Sum(r => AmountOf(r, schedulesById)),
                            GroupedById = spec.Id.ToString(),
                            DoctorsOfDepartmentList = specRows.Where(r => doctors.ContainsKey(r.DoctorId))
                                .GroupBy(r => r.DoctorId)
                                .Select(dg => new DoctorOfDepartmentVM
                                {
                                    DoctorName = $"{doctors[dg.Key].FirstName} {doctors[dg.Key].LastName}".Trim(),
                                    DoctorId = dg.Key.ToString(),
                                    DoctorImg = doctors[dg.Key].Photo,
                                    TotalSum = dg.Sum(r => AmountOf(r, schedulesById)),
                                    TicketsCount = dg.Count(),
                                    PatientsCount = dg.Select(r => r.PatientId).Distinct().Count(),
                                }).ToList(),
                        };
                    }).ToList();
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        /// <summary>Backs the Doctor Earnings report — each doctor's
        /// ticket count/revenue for the given month and for the whole
        /// year, side by side, so "how much did Dr. X make this month vs
        /// this year" doesn't require switching the Tickets Dashboard's
        /// period tabs back and forth per doctor. Every doctor who has at
        /// least one schedule is listed (zero-filled if they have no
        /// reservations yet this month/year) — same reasoning as
        /// GetBySpeciality: a doctor with nothing booked yet shouldn't
        /// silently vanish from the report.</summary>
        public BaseResponseWithData<List<DoctorEarningsVM>> GetDoctorEarnings(int year, int month, int? specialityId, DateTime? from, DateTime? to)
        {
            var response = new BaseResponseWithData<List<DoctorEarningsVM>> { Data = new List<DoctorEarningsVM>() };
            try
            {
                var monthFrom = new DateTime(year, month, 1);
                var monthTo = monthFrom.AddMonths(1).AddDays(-1);
                var yearFrom = new DateTime(year, 1, 1);
                var yearTo = new DateTime(year, 12, 31);
                var hasRange = from.HasValue && to.HasValue;

                var schedulesById = _unitOfWork.DoctorSchedules.GetAll().ToDictionary(s => s.Id, s => s);
                var specialities = _unitOfWork.Specialities.GetAll().ToDictionary(s => s.Id, s => s);
                var doctors = _unitOfWork.Users.GetAll().ToDictionary(u => u.Id, u => u);

                var yearRows = _unitOfWork.MedicalReservations
                    .FindAll(r => r.Active && r.ReservationDate.Date >= yearFrom.Date && r.ReservationDate.Date <= yearTo.Date)
                    .ToList();
                var yearByDoctor = yearRows.GroupBy(r => r.DoctorId).ToDictionary(g => g.Key, g => g.ToList());

                // The custom range can fall outside the selected year
                // (e.g. a range spanning two calendar years), so it's its
                // own query rather than a slice of yearRows.
                var rangeByDoctor = hasRange
                    ? _unitOfWork.MedicalReservations
                        .FindAll(r => r.Active && r.ReservationDate.Date >= from!.Value.Date && r.ReservationDate.Date <= to!.Value.Date)
                        .GroupBy(r => r.DoctorId)
                        .ToDictionary(g => g.Key, g => g.ToList())
                    : new Dictionary<long, List<MedicalReservation>>();

                // Every doctor who has at least one schedule is a real
                // clinical doctor for this report's purposes — a plain
                // staff/admin account with no schedule at all was never a
                // "doctor" to begin with and has nothing to earn.
                // Speciality comes from the doctor's own SCHEDULES (the
                // same source the Tickets Dashboard and Doctor Schedule
                // screens use), not the User.SpecialityId field — that
                // field is only ever set for doctors created through the
                // "Add Doctor" dialog's optional specialty picker, so most
                // doctors here would otherwise show no specialty at all.
                var specialityByDoctor = schedulesById.Values
                    .Where(s => s.SpecialityId.HasValue)
                    .GroupBy(s => s.DoctorId)
                    .ToDictionary(g => g.Key, g => g.GroupBy(s => s.SpecialityId!.Value).OrderByDescending(gg => gg.Count()).First().Key);
                var doctorIds = schedulesById.Values.Select(s => s.DoctorId).Distinct()
                    .Where(id => !specialityId.HasValue || specialityByDoctor.GetValueOrDefault(id) == specialityId.Value);

                response.Result = true;
                response.Data = doctorIds
                    .Where(doctors.ContainsKey)
                    .Select(id =>
                    {
                        var doctor = doctors[id];
                        var yearList = yearByDoctor.TryGetValue(id, out var yl) ? yl : new List<MedicalReservation>();
                        var monthList = yearList.Where(r => r.ReservationDate.Date >= monthFrom.Date && r.ReservationDate.Date <= monthTo.Date).ToList();
                        var rangeList = rangeByDoctor.TryGetValue(id, out var rl) ? rl : new List<MedicalReservation>();
                        var spec = specialityByDoctor.TryGetValue(id, out var specId) && specialities.TryGetValue(specId, out var s) ? s : null;
                        return new DoctorEarningsVM
                        {
                            DoctorId = id.ToString(),
                            DoctorName = $"{doctor.FirstName} {doctor.LastName}".Trim(),
                            DoctorNameAr = $"{doctor.ArFirstName} {doctor.ArLastName}".Trim(),
                            SpecialityName = spec?.Name,
                            SpecialityNameAr = spec?.NameAr,
                            MonthCount = monthList.Count,
                            MonthSum = monthList.Sum(r => AmountOf(r, schedulesById)),
                            YearCount = yearList.Count,
                            YearSum = yearList.Sum(r => AmountOf(r, schedulesById)),
                            RangeCount = hasRange ? rangeList.Count : 0,
                            RangeSum = hasRange ? rangeList.Sum(r => AmountOf(r, schedulesById)) : 0,
                        };
                    })
                    .OrderByDescending(d => d.YearSum)
                    .ToList();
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
