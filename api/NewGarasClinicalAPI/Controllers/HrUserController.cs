using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    [Route("HrUser")]
    [ApiController]
    public class HrUserController : ControllerBase
    {
        private readonly IHrUserService _hrUserService;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public HrUserController(IHrUserService hrUserService, ClinicalDbContext context)
        {
            _hrUserService = hrUserService;
            _context = context;
        }

        [HttpGet("GetHrUserListDDl")]
        public IActionResult GetHrUserListDdl([FromHeader] int? DoctorSpecialtyId, [FromHeader] string SearchKey, [FromHeader] int? CurrentPage, [FromHeader] int? NumberOfItemsPerPage)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new BaseResponseWithDataAndHeader<HrUserListData> { Result = false, Errors = validation.Errors });
            return Ok(_hrUserService.GetHrUserListDdl(DoctorSpecialtyId, SearchKey, CurrentPage, NumberOfItemsPerPage));
        }
    }
}
