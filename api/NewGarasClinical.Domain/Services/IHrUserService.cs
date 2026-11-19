using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Services
{
    public interface IHrUserService
    {
        BaseResponseWithDataAndHeader<HrUserListData> GetHrUserListDdl(int? doctorSpecialtyId, string searchKey, int? currentPage, int? numberOfItemsPerPage);
    }
}
