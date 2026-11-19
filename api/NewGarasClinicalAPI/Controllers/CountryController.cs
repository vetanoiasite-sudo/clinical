using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    [Route("api/Country")]
    [ApiController]
    public class CountryController : ControllerBase
    {
        private readonly IDoctorScheduleService _service;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public CountryController(IDoctorScheduleService service, ClinicalDbContext context)
        {
            _service = service;
            _context = context;
        }

        [HttpGet("Nationality")]
        public IActionResult Nationality()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new NationalityListResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetNationalities());
        }
    }
}
