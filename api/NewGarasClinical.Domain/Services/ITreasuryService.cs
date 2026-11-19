using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Services
{
    public interface ITreasuryService
    {
        PostResponseModel OpenTreasury(AddMedicalOpenBalanceRequest request, long createdById);
        BaseResponse CloseTreasury(AddMedicalClosingBalanceRequest request);
        BaseResponseWithData<TreasuryRowVM> GetLastTreasury(int? posNumberId);
        BaseResponseWithDataAndHeader<List<TreasuryRowVM>> GetTreasuryHistory(int? posNumberId, DateTime? from, DateTime? to, int? currentPage, int? numberOfItemsPerPage);
        PostResponseModel AddPosNumber(AddPosNumberRequest request);
        BaseResponseWithData<List<PosNumberDdlItem>> GetPosNumberDdl();
    }
}
