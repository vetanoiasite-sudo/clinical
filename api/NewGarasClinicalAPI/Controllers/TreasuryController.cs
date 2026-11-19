using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    [Route("Medical")]
    [ApiController]
    public class TreasuryController : ControllerBase
    {
        private readonly ITreasuryService _service;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public TreasuryController(ITreasuryService service, ClinicalDbContext context)
        {
            _service = service;
            _context = context;
        }

        [HttpPost("AddMedicalOpenBalance")]
        public IActionResult AddMedicalOpenBalance(AddMedicalOpenBalanceRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.treasury");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.OpenTreasury(request, validation.UserId));
        }

        [HttpPost("AddMedicalClosingBalance")]
        public IActionResult AddMedicalClosingBalance(AddMedicalClosingBalanceRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.treasury");
            if (!validation.Result) return Ok(new BaseResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.CloseTreasury(request));
        }

        [HttpGet("GetMedicalDailyTreasuryBalance")]
        public IActionResult GetMedicalDailyTreasuryBalance([FromHeader] int? PosNumberId, [FromHeader] string Type)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.treasury");
            if (!validation.Result) return Ok(new BaseResponseWithData<TreasuryRowVM> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetLastTreasury(PosNumberId));
        }

        [HttpGet("GetAllMedicalDailyTreasuryBalance")]
        public IActionResult GetAllMedicalDailyTreasuryBalance([FromHeader] int? PosNumberId, [FromHeader] DateTime? From, [FromHeader] DateTime? To, [FromHeader] string Type, [FromHeader] int? CurrentPage, [FromHeader] int? NumberOfItemsPerPage)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.treasury");
            if (!validation.Result) return Ok(new BaseResponseWithDataAndHeader<List<TreasuryRowVM>> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetTreasuryHistory(PosNumberId, From, To, CurrentPage, NumberOfItemsPerPage));
        }

        [HttpPost("AddPosNumber")]
        public IActionResult AddPosNumber(AddPosNumberRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.treasury");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.AddPosNumber(request));
        }

        [HttpGet("GetPosNumberDDL")]
        public IActionResult GetPosNumberDdl()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.treasury");
            if (!validation.Result) return Ok(new BaseResponseWithData<List<PosNumberDdlItem>> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetPosNumberDdl());
        }
    }
}
