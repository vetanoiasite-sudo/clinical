using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    [Route("HR/Branch")]
    [ApiController]
    public class HrBranchController : ControllerBase
    {
        private readonly IDoctorScheduleService _service;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public HrBranchController(IDoctorScheduleService service, ClinicalDbContext context)
        {
            _service = service;
            _context = context;
        }

        [HttpGet("GetBranchesList")]
        public IActionResult GetBranchesList()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetBranchesDdl());
        }
    }
}
