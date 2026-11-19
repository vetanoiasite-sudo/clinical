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
    public class MedicalController : ControllerBase
    {
        private readonly IDoctorScheduleService _service;
        private readonly IReservationService _reservationService;
        private readonly IPatientService _patientService;
        private readonly ClinicalDbContext _context;
        private readonly ApiHelper _helper = new();

        public MedicalController(IDoctorScheduleService service, IReservationService reservationService, IPatientService patientService, ClinicalDbContext context)
        {
            _service = service;
            _reservationService = reservationService;
            _patientService = patientService;
            _context = context;
        }

        [HttpGet("GetDoctorSchedulestatus")]
        public IActionResult GetDoctorScheduleStatus()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetDoctorScheduleStatusDdl());
        }

        [HttpGet("GetSpecialityListForDoctorSchedule")]
        public IActionResult GetSpecialityListForDoctorSchedule()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetSpecialityDdl());
        }

        [HttpGet("GetWeekDaysListForDoctorSchedule")]
        public IActionResult GetWeekDaysListForDoctorSchedule()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetWeekDaysDdl());
        }

        [HttpGet("GetPercentageTypeListForDoctorSchedule")]
        public IActionResult GetPercentageTypeListForDoctorSchedule()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetPercentageTypeDdl());
        }

        /// <summary>Local-only convenience — see IDoctorScheduleService.GetDoctorsDdl.</summary>
        [HttpGet("GetDoctorsDDL")]
        public IActionResult GetDoctorsDdl()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetDoctorsDdl());
        }

        [HttpGet("GetDoctorScheduleListGroupedByDoctorName")]
        public IActionResult GetDoctorScheduleListGroupedByDoctorName([FromHeader] string DayDate, [FromHeader] int? SpecialtyID, [FromHeader] string SearchKey)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<DoctorScheduleByDoctorData> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetDoctorScheduleGroupedByDoctor(DayDate, SpecialtyID, SearchKey));
        }

        [HttpGet("GetDoctorScheduleList")]
        public IActionResult GetDoctorScheduleList([FromHeader] string DayDate, [FromHeader] int? SpecialtyID, [FromHeader] long? DoctorID)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<FlatScheduleData> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetDoctorScheduleFlat(DayDate, SpecialtyID, DoctorID));
        }

        [HttpGet("GetDoctorSchedulePerWeek")]
        public IActionResult GetDoctorSchedulePerWeek([FromHeader] DateTime? DateFrom, [FromHeader] DateTime? DateTo, [FromHeader] int? SpecialtyID, [FromHeader] long? DoctorID, [FromHeader] int? BranchID)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithData<List<WeekScheduleRowVM>> { Result = false, Errors = validation.Errors });
            return Ok(_service.GetDoctorSchedulePerWeek(DateFrom, DateTo, SpecialtyID, DoctorID, BranchID));
        }

        [HttpPost("AddDoctorSchedule")]
        public IActionResult AddDoctorSchedule(AddDoctorScheduleRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.AddDoctorSchedule(request));
        }

        [HttpPost("EditDoctorSchedule")]
        public IActionResult EditDoctorSchedule(EditDoctorScheduleRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.EditDoctorSchedule(request));
        }

        /// <summary>Not a confirmed real endpoint — see IDoctorScheduleService.DeleteDoctorSchedule.</summary>
        [HttpPost("DeleteDoctorSchedule")]
        public IActionResult DeleteDoctorSchedule([FromHeader] long Id)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.DeleteDoctorSchedule(Id));
        }

        [HttpPost("CreateDoctorUser")]
        [Consumes("multipart/form-data")]
        public IActionResult CreateDoctorUser([FromForm] CreateDoctorUserRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_service.CreateDoctorUser(request));
        }

        [HttpGet("GetPaymentMethodDDL")]
        public IActionResult GetPaymentMethodDdl()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetPaymentMethodDdl());
        }

        [HttpGet("GetPatientTypeDDl")]
        public IActionResult GetPatientTypeDdl()
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new DoctorScheduleDdlResponse { Result = false, Errors = validation.Errors });
            return Ok(_service.GetPatientTypeDdl());
        }

        [HttpGet("GetMedicalReservationList")]
        public IActionResult GetMedicalReservationList(
            [FromHeader] long? DoctorID, [FromHeader] DateTime? StartDate, [FromHeader] DateTime? EndDate,
            [FromHeader] long? DoctorScheduleID, [FromHeader] int? Serial, [FromHeader] long? PatientID,
            [FromHeader] int? Room, [FromHeader] int? SpecialtyID, [FromHeader] string ReservationTyps,
            [FromHeader] long? ParentID, [FromHeader] int? currentPage, [FromHeader] int? numberOfItemsPerPage)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "view.adminScreens");
            if (!validation.Result) return Ok(new BaseResponseWithDataAndHeader<MedicalReservationListData> { Result = false, Errors = validation.Errors });
            return Ok(_reservationService.GetMedicalReservationList(DoctorID, StartDate, EndDate, DoctorScheduleID, Serial, PatientID, Room, SpecialtyID, ReservationTyps, ParentID, currentPage, numberOfItemsPerPage));
        }

        [HttpGet("GetListOfSerialReserved")]
        public IActionResult GetListOfSerialReserved([FromHeader] long? DoctorID, [FromHeader] long? DoctorScheduleID, [FromHeader] DateTime? DayDate)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            if (!validation.Result) return Ok(new BaseResponseWithData<List<int>> { Result = false, Errors = validation.Errors });
            return Ok(_reservationService.GetListOfSerialReserved(DoctorID, DoctorScheduleID, DayDate));
        }

        [HttpPost("AddMedicalReservation")]
        public IActionResult AddMedicalReservation(AddMedicalReservationRequest request, [FromHeader] int? NumberOfTickets)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "register.patients");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_reservationService.AddMedicalReservation(request, NumberOfTickets));
        }

        /// <summary>Not a confirmed real endpoint — see IReservationService.CancelMedicalReservation.</summary>
        [HttpPost("CancelMedicalReservation")]
        public IActionResult CancelMedicalReservation([FromHeader] long Id)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "register.patients");
            if (!validation.Result) return Ok(new BaseResponse { Result = false, Errors = validation.Errors });
            return Ok(_reservationService.CancelMedicalReservation(Id));
        }

        [HttpPost("MoveReservationListToAnotherSchedule")]
        public IActionResult MoveReservationListToAnotherSchedule(MoveReservationListToAnotherScheduleRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "register.patients");
            if (!validation.Result) return Ok(new BaseResponse { Result = false, Errors = validation.Errors });
            return Ok(_reservationService.MoveReservationListToAnotherSchedule(request));
        }

        [HttpPost("MoveReservationsToAnotherDoctor")]
        public IActionResult MoveReservationsToAnotherDoctor(MoveReservationsToAnotherDoctorRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "manage.schedule");
            if (!validation.Result) return Ok(new BaseResponse { Result = false, Errors = validation.Errors });
            return Ok(_reservationService.MoveReservationsToAnotherDoctor(request));
        }

        [HttpPost("AddClientPatientInfo")]
        public IActionResult AddClientPatientInfo(AddClientPatientInfoRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "register.patients");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_patientService.AddClientPatientInfo(request));
        }

        /// <summary>Not a confirmed real endpoint — see IPatientService.DeletePatient.</summary>
        [HttpPost("DeletePatient")]
        public IActionResult DeletePatient([FromHeader] long Id)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "register.patients");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_patientService.DeletePatient(Id));
        }

        /// <summary>Not a confirmed real endpoint — see IPatientService.GetPatientList.</summary>
        [HttpGet("GetPatientList")]
        public IActionResult GetPatientList([FromHeader] string SearchKey)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "register.patients");
            if (!validation.Result) return Ok(new BaseResponseWithData<PatientListData> { Result = false, Errors = validation.Errors });
            return Ok(_patientService.GetPatientList(SearchKey));
        }

        /// <summary>Not a confirmed real endpoint — see IPatientService.UpdatePatientInfo.</summary>
        [HttpPost("UpdatePatientInfo")]
        public IActionResult UpdatePatientInfo(UpdatePatientInfoRequest request)
        {
            var validation = _helper.ValidateHeader(Request.Headers, _context);
            _helper.RequirePermission(validation, "register.patients");
            if (!validation.Result) return Ok(new PostResponseModel { Result = false, Errors = validation.Errors });
            return Ok(_patientService.UpdatePatientInfo(request));
        }
    }
}
