using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Services
{
    public interface ISettingsService
    {
        BaseResponseWithData<List<WorkingHoursRowVM>> GetWorkingHours();
        BaseResponse UpdateWorkingHours(UpdateWorkingHoursRequest request);
        BaseResponseWithData<List<ClinicFeatureVM>> GetFeatures();
        BaseResponse UpdateFeatures(UpdateFeaturesRequest request);
    }
}
