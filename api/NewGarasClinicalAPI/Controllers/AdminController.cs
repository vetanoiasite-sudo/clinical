using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    [Route("Admin")]
    [ApiController]
    public class AdminController : ControllerBase
    {
        private readonly IDoctorScheduleService _service;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public AdminController(IDoctorScheduleService service, ClinicalDbContext context)
        {
            _service = service;
            _context = context;
        }

        [HttpPost("AddEditTeamIndex")]
        public IActionResult AddEditTeamIndex(AddEditTeamIndexRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.AddEditTeamIndex(request));
        }
    }
}
