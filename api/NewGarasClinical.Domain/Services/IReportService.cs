using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Services
{
    public interface IReportService
    {
        SalesOfferListResponse GetSalesOfferListForMedical(long? creatorId, int? branchId, string clientName, DateTime? from, DateTime? to, int? currentPage, int? numberOfItemsPerPage);

        /// <summary>Writes a real .xlsx under {webRootPath}/exports and returns
        /// its absolute URL (`Data` on the real endpoint is a plain URL string,
        /// not a file — see excel_model.dart).</summary>
        BaseResponseWithData<string> ExportExcel(DateTime? from, DateTime? to, long? userId, string webRootPath, string baseUrl);

        /// <summary>Same contract as ExportExcel, writes a minimal real .pdf.</summary>
        BaseResponseWithData<string> ExportPdf(DateTime? fromDate, DateTime? toDate, long? userId, string webRootPath, string baseUrl);
    }
}
