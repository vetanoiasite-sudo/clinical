using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    [Route("Client")]
    [ApiController]
    public class ClientController : ControllerBase
    {
        private readonly IPatientService _patientService;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public ClientController(IPatientService patientService, ClinicalDbContext context)
        {
            _patientService = patientService;
            _context = context;
        }

        [HttpGet("GetClientList")]
        public IActionResult GetClientList([FromHeader] string SearchKey, [FromHeader] string ClientType)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_patientService.GetClientList(SearchKey, ClientType));
        }
    }
}
