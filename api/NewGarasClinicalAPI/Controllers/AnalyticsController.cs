using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    /// <summary>Tickets Dashboard + Reports. Every real-app action here reuses
    /// a generic cross-module "SalesOffer"/"InternalTicket" concept
    /// (OfferType=ExtClinics) that has no local equivalent — this slice
    /// derives the same shapes from MedicalReservation instead (see
    /// AnalyticsService's and ReportService's header comments). Every action
    /// here is gated behind "view.adminScreens" — the old app's own hardcoded
    /// userId=="1" gate for these exact screens (see lib/types.ts). The
    /// "export.allCreators" permission is NOT enforced here: this schema
    /// never tracks a reservation's creator, so the CreatorId filter is
    /// already a no-op for every role, not a gap worth gating.</summary>
    [Route("Medical")]
    [ApiController]
    public class AnalyticsController : ControllerBase
    {
        private readonly IAnalyticsService _analytics;
        private readonly IReportService _reports;
        private readonly ClinicalDbContext _context;
        private readonly IWebHostEnvironment _env;
        private readonly ApiHelper _helper = new();

        public AnalyticsController(IAnalyticsService analytics, IReportService reports, ClinicalDbContext context, IWebHostEnvironment env)
        {
            _analytics = analytics;
            _reports = reports;
            _context = context;
            _env = env;
        }

        [HttpGet("GetMedicalDashboard")]
        public IActionResult GetMedicalDashboard([FromHeader] int year, [FromHeader] int? month, [FromHeader] int? day, [FromHeader] DateTime? From, [FromHeader] DateTime? To)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<DashboardHeaderData> { Result = false, Errors = validation.Errors });
            return Ok(_analytics.GetDashboard(year == 0 ? DateTime.Today.Year : year, month, day, From, To));
        }

        [HttpGet("GetTopDoctors")]
        public IActionResult GetTopDoctors([FromHeader] int year, [FromHeader] int? month, [FromHeader] int? day, [FromHeader] long? CreatorId, [FromHeader] DateTime? From, [FromHeader] DateTime? To)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<List<TopDoctorVM>> { Result = false, Errors = validation.Errors });
            return Ok(_analytics.GetTopDoctors(year == 0 ? DateTime.Today.Year : year, month, day, CreatorId, From, To));
        }

        [HttpGet("GetMedicalByCategories")]
        public IActionResult GetMedicalByCategories([FromHeader] int year, [FromHeader] int? month, [FromHeader] int? day, [FromHeader] long? CreatorId, [FromHeader] DateTime? From, [FromHeader] DateTime? To)
            => GetBreakdown(year, month, day, CreatorId, From, To);

        [HttpGet("GetMedicalByTeams")]
        public IActionResult GetMedicalByTeams([FromHeader] int year, [FromHeader] int? month, [FromHeader] int? day, [FromHeader] long? CreatorId, [FromHeader] DateTime? From, [FromHeader] DateTime? To)
            => GetBreakdown(year, month, day, CreatorId, From, To);

        [HttpGet("GetMedicalByItemCategories")]
        public IActionResult GetMedicalByItemCategories([FromHeader] int year, [FromHeader] int? month, [FromHeader] int? day, [FromHeader] long? CreatorId, [FromHeader] DateTime? From, [FromHeader] DateTime? To)
            => GetBreakdown(year, month, day, CreatorId, From, To);

        private IActionResult GetBreakdown(int year, int? month, int? day, long? creatorId, DateTime? from, DateTime? to)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<DepartmentBreakdownData> { Result = false, Errors = validation.Errors });
            return Ok(_analytics.GetBySpeciality(year == 0 ? DateTime.Today.Year : year, month, day, creatorId, from, to));
        }

        [HttpGet("GetDoctorEarnings")]
        public IActionResult GetDoctorEarnings([FromHeader] int year, [FromHeader] int? month, [FromHeader] int? SpecialityId, [FromHeader] DateTime? From, [FromHeader] DateTime? To)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<List<DoctorEarningsVM>> { Result = false, Errors = validation.Errors });
            var today = DateTime.Today;
            return Ok(_analytics.GetDoctorEarnings(year == 0 ? today.Year : year, month is > 0 and <= 12 ? month.Value : today.Month, SpecialityId, From, To));
        }

        [HttpGet("GetSalesOfferListForMedical")]
        public IActionResult GetSalesOfferListForMedical([FromHeader] long? CreatorId, [FromHeader] int? BranchId, [FromHeader] string ClientName, [FromHeader] DateTime? From, [FromHeader] DateTime? To, [FromHeader] int? CurrentPage, [FromHeader] int? NumberOfItemsPerPage)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new SalesOfferListResponse { Result = false, Errors = validation.Errors });
            return Ok(_reports.GetSalesOfferListForMedical(CreatorId, BranchId, ClientName, From, To, CurrentPage, NumberOfItemsPerPage));
        }

        [HttpGet("GetSalesOfferForStoreExcel")]
        public IActionResult GetSalesOfferForStoreExcel([FromHeader(Name = "from")] DateTime? from, [FromHeader(Name = "to")] DateTime? to, [FromHeader] long? UserId)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<string> { Result = false, Errors = validation.Errors });
            return Ok(_reports.ExportExcel(from, to, UserId, WebRoot, $"{Request.Scheme}://{Request.Host}"));
        }

        [HttpGet("GetSalesOfferForStoreForAllUsersPDF")]
        public IActionResult GetSalesOfferForStoreForAllUsersPdf([FromHeader] DateTime? FromDate, [FromHeader] DateTime? ToDate, [FromHeader] long? UserId)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<string> { Result = false, Errors = validation.Errors });
            return Ok(_reports.ExportPdf(FromDate, ToDate, UserId, WebRoot, $"{Request.Scheme}://{Request.Host}"));
        }

        private string WebRoot => _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
    }
}
