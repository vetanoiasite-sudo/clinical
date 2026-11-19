using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Services
{
    public interface IDoctorScheduleService
    {
        DoctorScheduleDdlResponse GetDoctorScheduleStatusDdl();
        DoctorScheduleDdlResponse GetSpecialityDdl();
        DoctorScheduleDdlResponse GetWeekDaysDdl();
        DoctorScheduleDdlResponse GetPercentageTypeDdl();
        DoctorScheduleDdlResponse GetDoctorsDdl();
        DoctorScheduleDdlResponse GetPaymentMethodDdl();
        DoctorScheduleDdlResponse GetPatientTypeDdl();
        DoctorScheduleDdlResponse GetBranchesDdl();
        NationalityListResponse GetNationalities();

        BaseResponseWithDataAndHeader<DoctorRoomListData> GetDoctorRoomList(string searchKey, int? currentPage, int? numberOfItemsPerPage);
        PostResponseModel AddRoom(AddRoomRequest request);
        PostResponseModel UpdateRoom(UpdateRoomRequest request);
        PostResponseModel DeleteRoom(int id);

        BaseResponseWithDataAndHeader<DoctorScheduleByRoomData> GetDoctorScheduleByRoom(string day, int? currentPage, int? numberOfItemsPerPage, string searchKey);
        BaseResponseWithData<DoctorScheduleByDoctorData> GetDoctorScheduleGroupedByDoctor(string dayDate, int? specialtyId, string searchKey);
        BaseResponseWithData<FlatScheduleData> GetDoctorScheduleFlat(string dayDate, int? specialtyId, long? doctorId);
        BaseResponseWithData<List<WeekScheduleRowVM>> GetDoctorSchedulePerWeek(DateTime? dateFrom, DateTime? dateTo, int? specialtyId, long? doctorId, int? branchId);
        PostResponseModel AddDoctorSchedule(AddDoctorScheduleRequest request);
        PostResponseModel EditDoctorSchedule(EditDoctorScheduleRequest request);
        PostResponseModel DeleteDoctorSchedule(long id);

        PostResponseModel CreateDoctorUser(CreateDoctorUserRequest request);
        PostResponseModel AddEditTeamIndex(AddEditTeamIndexRequest request);
    }
}
