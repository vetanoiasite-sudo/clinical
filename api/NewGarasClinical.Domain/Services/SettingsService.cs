using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

namespace NewGarasClinical.Domain.Services
{
    /// <summary>Clinic-wide config — this project's own addition, no real-app
    /// equivalent was traced (the real app has no such screen). Working
    /// hours are PER WEEKDAY: a clinic can be closed entirely on a given
    /// day (IsWorkingDay = false, a standing weekly holiday — Friday, say)
    /// or simply open different hours on different days (open later on
    /// weekends). The schedule grids (/doctor-schedule, /clinic-reservation)
    /// default their time window to whichever day is being viewed.</summary>
    public class SettingsService : ISettingsService
    {
        private readonly IUnitOfWork _unitOfWork;

        public SettingsService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        /// <summary>The fixed catalog of optional modules a clinic may or may
        /// not have — the same 18 department cards as /dashboard
        /// (ClinicsDashboardEN.dc.html), since that hub is exactly "which
        /// departments does this clinic have". Display names live here, not
        /// in the DB; only each key's on/off state is stored
        /// (ClinicFeatures).</summary>
        private static readonly (string Key, string Name, string NameAr)[] FeatureCatalog = new[]
        {
            ("rays", "Rays", "أشعة"),
            ("analysisLab", "Analysis Lab", "معمل تحليل"),
            ("pharmacy", "Pharmacy", "صيدلية"),
            ("outpatient", "Outpatient Clinics", "عيادات خارجية"),
            ("emergency", "Emergency", "طوارئ"),
            ("physio", "Physiotherapy", "علاج طبيعي"),
            ("accounts", "Accounts", "حسابات"),
            ("patientAffairs", "Patient Affairs", "شئون مرضى"),
            ("historyPatient", "History Patient", "التاريخ العلاجي"),
            ("hotelRooms", "Hotel Rooms", "غرف فندقية"),
            ("posBazaar", "POS – Bazaar", "نقاط بيع - بازار"),
            ("operations", "Operations", "عمليات"),
            ("internal", "Internal", "داخلي"),
            ("purchasing", "Purchasing", "مشتريات"),
            ("stores", "Stores", "مخازن"),
            ("hr", "Human Resources", "موارد بشرية"),
            ("contracts", "Contracts & PR", "تعاقدات وعلاقات عامة"),
            ("dataAnalysis", "Data Analysis", "تحليل بيانات"),
        };

        public BaseResponseWithData<List<WorkingHoursRowVM>> GetWorkingHours()
        {
            var response = new BaseResponseWithData<List<WorkingHoursRowVM>>();
            try
            {
                // Same display order as the Weekday dropdown (GetWeekDaysDdl)
                // — Saturday first, matching Egypt's calendar week.
                var weekDays = _unitOfWork.WeekDays.GetAll().OrderBy(w => w.Id == 7 ? 0 : w.Id).ToList();
                var hoursByDay = _unitOfWork.ClinicWorkingHours.GetAll().ToDictionary(h => h.WeekDayId);

                response.Result = true;
                response.Data = weekDays.Select(w =>
                {
                    hoursByDay.TryGetValue(w.Id, out var h);
                    return new WorkingHoursRowVM
                    {
                        WeekDayId = w.Id,
                        WeekDayName = w.Name,
                        WeekDayNameAr = w.NameAr,
                        IsWorkingDay = h?.IsWorkingDay ?? true,
                        OpeningTime = h?.OpeningTime ?? "08:00:00",
                        ClosingTime = h?.ClosingTime ?? "20:00:00",
                    };
                }).ToList();
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponse UpdateWorkingHours(UpdateWorkingHoursRequest request)
        {
            var response = new BaseResponse();
            try
            {
                if (request.Days == null || request.Days.Count == 0)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Days is required" });
                    return response;
                }

                foreach (var day in request.Days)
                {
                    if (day.IsWorkingDay && string.CompareOrdinal(day.OpeningTime ?? "", day.ClosingTime ?? "") >= 0)
                    {
                        response.Result = false;
                        response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = $"ClosingTime must be after OpeningTime for weekday {day.WeekDayId}" });
                        return response;
                    }

                    var existing = _unitOfWork.ClinicWorkingHours.GetById(day.WeekDayId);
                    if (existing == null)
                    {
                        _unitOfWork.ClinicWorkingHours.Add(new ClinicWorkingHours
                        {
                            WeekDayId = day.WeekDayId, IsWorkingDay = day.IsWorkingDay,
                            OpeningTime = day.OpeningTime, ClosingTime = day.ClosingTime,
                        });
                    }
                    else
                    {
                        existing.IsWorkingDay = day.IsWorkingDay;
                        existing.OpeningTime = day.OpeningTime;
                        existing.ClosingTime = day.ClosingTime;
                        _unitOfWork.ClinicWorkingHours.Update(existing);
                    }
                }
                _unitOfWork.Complete();

                response.Result = true;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<List<ClinicFeatureVM>> GetFeatures()
        {
            var response = new BaseResponseWithData<List<ClinicFeatureVM>>();
            try
            {
                var enabledByKey = _unitOfWork.ClinicFeatures.GetAll().ToDictionary(f => f.FeatureKey, f => f.IsEnabled);
                response.Result = true;
                response.Data = FeatureCatalog.Select(f => new ClinicFeatureVM
                {
                    FeatureKey = f.Key,
                    Name = f.Name,
                    NameAr = f.NameAr,
                    IsEnabled = enabledByKey.TryGetValue(f.Key, out var enabled) && enabled,
                }).ToList();
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponse UpdateFeatures(UpdateFeaturesRequest request)
        {
            var response = new BaseResponse();
            try
            {
                var knownKeys = FeatureCatalog.Select(f => f.Key).ToHashSet();
                foreach (var feature in request.Features ?? new List<FeatureInput>())
                {
                    if (!knownKeys.Contains(feature.FeatureKey)) continue;

                    var existing = _unitOfWork.ClinicFeatures.GetById(feature.FeatureKey);
                    if (existing == null)
                        _unitOfWork.ClinicFeatures.Add(new ClinicFeature { FeatureKey = feature.FeatureKey, IsEnabled = feature.IsEnabled });
                    else
                    {
                        existing.IsEnabled = feature.IsEnabled;
                        _unitOfWork.ClinicFeatures.Update(existing);
                    }
                }
                _unitOfWork.Complete();

                response.Result = true;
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
