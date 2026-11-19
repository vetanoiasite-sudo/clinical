using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinicalAPI.Helper;

namespace NewGarasClinicalAPI.Controllers
{
    [Route("Medical/DoctorRoom")]
    [ApiController]
    public class DoctorRoomController : ControllerBase
    {
        private readonly IDoctorScheduleService _service;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public DoctorRoomController(IDoctorScheduleService service, ClinicalDbContext context)
        {
            _service = service;
            _context = context;
        }

        // Bug fixed here: every sibling action in this controller requires
        // "manage.schedule" — this one was missing the check entirely, so any
        // logged-in role (including a plain reader) could call it directly.
        [HttpGet("GetDoctorRoomList")]
        public IActionResult GetDoctorRoomList([FromHeader] string SearchKey, [FromHeader] int? CurrentPage, [FromHeader] int? NumberOfItemsPerPage, [FromHeader] int? BranchID)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new BaseResponseWithDataAndHeader<DoctorRoomListData> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetDoctorRoomList(SearchKey, CurrentPage, NumberOfItemsPerPage));
        }

        [HttpPost("AddDoctorRoom")]
        public IActionResult AddDoctorRoom(AddRoomRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.AddRoom(request));
        }

        [HttpPost("UpdateDoctorRoom")]
        public IActionResult UpdateDoctorRoom(UpdateRoomRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.UpdateRoom(request));
        }

        /// <summary>Not a confirmed real endpoint (no delete was traced in the
        /// Flutter app) — this project's own addition, soft-deletes (Active=false)
        /// rather than a hard DB delete since rooms a schedule still references
        /// can't be hard-deleted anyway (FK Restrict).</summary>
        [HttpPost("DeleteDoctorRoom")]
        public IActionResult DeleteDoctorRoom([FromHeader] int Id)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.DeleteRoom(Id));
        }

        /// <summary>The real path (confirmed from end_points_constant.dart's
        /// `getDoctorScheduleByRoom` Uri) is "GetRoomsWithSchedule" under
        /// /Medical/DoctorRoom — NOT a "GetDoctorScheduleByRoom" path despite
        /// the Dart variable's own name.</summary>
        [HttpGet("GetRoomsWithSchedule")]
        public IActionResult GetRoomsWithSchedule([FromHeader] string Day, [FromHeader] int? CurrentPage, [FromHeader] int? NumberOfItemsPerPage, [FromHeader] string SearchKey)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithDataAndHeader<DoctorScheduleByRoomData> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetDoctorScheduleByRoom(Day, CurrentPage, NumberOfItemsPerPage, SearchKey));
        }
    }
}
