using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Services
{
    public interface IAnalyticsService
    {
        BaseResponseWithData<DashboardHeaderData> GetDashboard(int year, int? month, int? day, DateTime? from, DateTime? to);
        BaseResponseWithData<List<TopDoctorVM>> GetTopDoctors(int year, int? month, int? day, long? creatorId, DateTime? from, DateTime? to);
        BaseResponseWithData<DepartmentBreakdownData> GetBySpeciality(int year, int? month, int? day, long? creatorId, DateTime? from, DateTime? to);
        BaseResponseWithData<List<DoctorEarningsVM>> GetDoctorEarnings(int year, int month, int? specialityId, DateTime? from, DateTime? to);
    }
}
