using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Services
{
    public interface IPatientService
    {
        PostResponseModel AddClientPatientInfo(AddClientPatientInfoRequest request);
        DoctorScheduleDdlResponse GetClientList(string searchKey, string clientType);
        PostResponseModel DeletePatient(long id);
        BaseResponseWithData<PatientListData> GetPatientList(string searchKey);
        PostResponseModel UpdatePatientInfo(UpdatePatientInfoRequest request);
    }
}
