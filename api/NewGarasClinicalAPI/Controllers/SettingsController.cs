using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    /// <summary>This project's own addition — no real-app equivalent. Gated by
    /// "manage.schedule" like every other schedule-admin screen, since
    /// working hours directly drive the schedule grids' default window.</summary>
    [Route("Settings")]
    [ApiController]
    public class SettingsController : ControllerBase
    {
        private readonly ISettingsService _service;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public SettingsController(ISettingsService service, ClinicalDbContext context)
        {
            _service = service;
            _context = context;
        }

        [HttpGet("GetWorkingHours")]
        public IActionResult GetWorkingHours()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new BaseResponseWithData<List<WorkingHoursRowVM>> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetWorkingHours());
        }

        [HttpPost("UpdateWorkingHours")]
        public IActionResult UpdateWorkingHours(UpdateWorkingHoursRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new BaseResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.UpdateWorkingHours(request));
        }

        [HttpGet("GetFeatures")]
        public IActionResult GetFeatures()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new BaseResponseWithData<List<ClinicFeatureVM>> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetFeatures());
        }

        [HttpPost("UpdateFeatures")]
        public IActionResult UpdateFeatures(UpdateFeaturesRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new BaseResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.UpdateFeatures(request));
        }
    }
}
