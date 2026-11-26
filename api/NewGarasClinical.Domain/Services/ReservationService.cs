using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

namespace NewGarasClinical.Domain.Services
{
    public class ReservationService : IReservationService
    {
        private readonly IUnitOfWork _unitOfWork;

        public ReservationService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        public BaseResponseWithDataAndHeader<MedicalReservationListData> GetMedicalReservationList(
            long? doctorId, DateTime? startDate, DateTime? endDate, long? doctorScheduleId, int? serial,
            long? patientId, int? room, int? specialtyId, string reservationTypes, long? parentId,
            int? currentPage, int? numberOfItemsPerPage)
        {
            var response = new BaseResponseWithDataAndHeader<MedicalReservationListData> { Data = new MedicalReservationListData() };
            try
            {
                var types = (reservationTypes ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

                // Bug fixed here: this never excluded cancelled (Active=false)
                // reservations. Both real callers of this list — the "pick the
                // earlier examination" parent picker and the Move Reservations
                // dialog's "pick which to move" checklist — need only live
                // reservations; neither is built to show/manage cancelled ones,
                // so a cancelled booking was silently offered as if still valid.
                var paged = _unitOfWork.MedicalReservations.FindAllPaging(r =>
                    r.Active &&
                    (!doctorId.HasValue || r.DoctorId == doctorId) &&
                    (!startDate.HasValue || r.ReservationDate.Date >= startDate.Value.Date) &&
                    (!endDate.HasValue || r.ReservationDate.Date <= endDate.Value.Date) &&
                    (!doctorScheduleId.HasValue || r.DoctorScheduleId == doctorScheduleId) &&
                    (!serial.HasValue || r.Serial == serial) &&
                    (!patientId.HasValue || r.PatientId == patientId) &&
                    (!room.HasValue || r.RoomId == room) &&
                    (!parentId.HasValue || r.ParentId == parentId) &&
                    (types.Length == 0 || types.Contains(r.Type)),
                    currentPage, numberOfItemsPerPage);

                var patientIds = paged.Select(r => r.PatientId).Distinct().ToList();
                var patients = _unitOfWork.Patients.FindAll(p => patientIds.Contains(p.Id)).ToDictionary(p => p.Id, p => p.ClientName);

                // specialtyId filters by the reservation's own schedule's speciality — applied
                // after paging intentionally mirrors the simple in-memory filter style used
                // throughout this slice; fine at this data volume.
                var rows = paged.AsEnumerable();
                if (specialtyId.HasValue)
                {
                    var scheduleIds = _unitOfWork.DoctorSchedules.FindAll(s => s.SpecialityId == specialtyId).Select(s => s.Id).ToHashSet();
                    rows = rows.Where(r => scheduleIds.Contains(r.DoctorScheduleId));
                }

                var rowList = rows.ToList();
                var schedIds = rowList.Select(r => r.DoctorScheduleId).Distinct().ToList();
                var schedules = _unitOfWork.DoctorSchedules.FindAll(s => schedIds.Contains(s.Id)).ToDictionary(s => s.Id);
                var doctorIds = rowList.Select(r => r.DoctorId).Distinct().ToList();
                var doctorNames = _unitOfWork.Users.FindAll(u => doctorIds.Contains(u.Id))
                    .ToDictionary(u => u.Id, u => $"{u.FirstName} {u.LastName}".Trim());
                var roomNames = _unitOfWork.Rooms.GetAll().ToDictionary(x => x.Id, x => x.Name);
                var specialties = _unitOfWork.Specialities.GetAll().ToDictionary(x => x.Id);

                response.Result = true;
                response.Data.MedicalReservationList = rowList.Select(r => new ReservationRowVM
                {
                    ID = r.Id.ToString(),
                    DoctorID = r.DoctorId.ToString(),
                    DoctorScheduleID = r.DoctorScheduleId.ToString(),
                    Room = r.RoomId.ToString(),
                    Serial = r.Serial,
                    PatientID = r.PatientId.ToString(),
                    PatientName = patients.TryGetValue(r.PatientId, out var name) ? name : "",
                    ReservationDate = r.ReservationDate.ToString("yyyy-MM-dd"),
                    PatientTypeID = r.PatientTypeId?.ToString() ?? "",
                    Active = r.Active,
                    ParentID = r.ParentId?.ToString() ?? "",
                    DoctorName = doctorNames.TryGetValue(r.DoctorId, out var dn) ? dn : "",
                    RoomName = roomNames.TryGetValue(r.RoomId, out var rn) ? rn : "",
                    SpecialtyName = schedules.TryGetValue(r.DoctorScheduleId, out var sc) && sc.SpecialityId.HasValue
                        && specialties.TryGetValue(sc.SpecialityId.Value, out var sp) ? sp.Name : "",
                    SpecialtyNameAr = schedules.TryGetValue(r.DoctorScheduleId, out var sc3) && sc3.SpecialityId.HasValue
                        && specialties.TryGetValue(sc3.SpecialityId.Value, out var spAr) ? spAr.NameAr : "",
                    Type = r.Type ?? "",
                    Amount = schedules.TryGetValue(r.DoctorScheduleId, out var sc2)
                        ? (r.Type == "Consultation" ? sc2.ConsultationPrice : r.Type == "Examination" ? sc2.ExaminationPrice : 0)
                        : 0,
                }).ToList();

                response.PaginationHeader = new PaginationHeader
                {
                    CurrentPage = paged.CurrentPage,
                    ItemsPerPage = paged.PageSize,
                    TotalItems = paged.TotalCount,
                    TotalPages = paged.TotalPages,
                };
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<List<int>> GetListOfSerialReserved(long? doctorId, long? doctorScheduleId, DateTime? dayDate)
        {
            var response = new BaseResponseWithData<List<int>> { Data = new List<int>() };
            try
            {
                response.Result = true;
                response.Data = _unitOfWork.MedicalReservations.FindAll(r =>
                    (!doctorId.HasValue || r.DoctorId == doctorId) &&
                    (!doctorScheduleId.HasValue || r.DoctorScheduleId == doctorScheduleId) &&
                    (!dayDate.HasValue || r.ReservationDate.Date == dayDate.Value.Date) &&
                    r.Active)
                    .Select(r => r.Serial).OrderBy(s => s).ToList();
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public PostResponseModel AddMedicalReservation(AddMedicalReservationRequest request, int? numberOfTickets)
        {
            var response = new PostResponseModel();
            try
            {
                if (!_unitOfWork.DoctorSchedules.Any(s => s.Id == request.DoctorScheduleID))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Doctor schedule not found" });
                    return response;
                }
                if (!_unitOfWork.Patients.Any(p => p.Id == request.PatientID))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Patient not found" });
                    return response;
                }

                // Cash is the only accepted payment method (PaymentMethod Id 2):
                // every booking is recorded as cash regardless of what was sent.
                request.PaymentMethodId = 2;
                request.CardNumber = null;

                var ticketCount = numberOfTickets.GetValueOrDefault() > 0 ? numberOfTickets.Value : 1;
                // Same free-serial-picking rule the real app uses: keep the
                // requested serial if free, otherwise walk forward until one is.
                var existingActive = _unitOfWork.MedicalReservations.FindAll(r =>
                    r.DoctorScheduleId == request.DoctorScheduleID && r.ReservationDate.Date == request.ReservationDate.Date && r.Active)
                    .ToList();
                var reservedSerials = existingActive.Select(r => r.Serial).ToHashSet();

                // Capacity is enforced for ordinary bookings only — a "park"
                // booking (always sent with NumberOfTickets, PatientTypeID
                // forced to the "Park" lookup row) is deliberately the
                // overflow/queue path, same as the real app's own
                // PatientTypeID="1" park convention (see reservations.ts).
                // Bug fixed here: an EXISTING park booking was still being
                // counted toward capacity when checking a NEW normal booking
                // — that blocked normal bookings even while a serial number
                // looked free in the picker, because the picker only checks
                // "is this exact serial taken", not the capacity total. Park
                // reservations must be excluded from the count on both sides
                // of this rule, not just when they're being created.
                if (!numberOfTickets.HasValue)
                {
                    var schedule = _unitOfWork.DoctorSchedules.GetById(request.DoctorScheduleID);
                    var parkTypeId = _unitOfWork.PatientTypes.Find(t => t.Name == "Park")?.Id;
                    var normalActiveCount = parkTypeId.HasValue
                        ? existingActive.Count(r => r.PatientTypeId != parkTypeId)
                        : existingActive.Count;
                    // Bug fixed here: HoldQuantity's held-back serials (1..HoldQuantity,
                    // reserved for walk-ins/phone bookings — see SelectSlotDialog.tsx)
                    // come OUT of Capacity, not on top of it, so only
                    // Capacity-HoldQuantity slots were ever meant to be bookable
                    // through this normal flow. This check still compared against
                    // the full Capacity, so it could accept more normal bookings
                    // than the picker's own grid ever showed as available.
                    var bookableCapacity = schedule != null ? schedule.Capacity - (schedule.HoldQuantity ?? 0) : 0;
                    if (schedule != null && normalActiveCount >= bookableCapacity)
                    {
                        response.Result = false;
                        response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "This schedule is already fully booked" });
                        return response;
                    }
                }

                long lastId = 0;
                var nextSerial = request.Serial;
                for (var i = 0; i < ticketCount; i++)
                {
                    while (reservedSerials.Contains(nextSerial)) nextSerial++;
                    reservedSerials.Add(nextSerial);

                    var reservation = new MedicalReservation
                    {
                        DoctorId = request.DoctorID,
                        Serial = nextSerial,
                        ReservationDate = request.ReservationDate,
                        PatientId = request.PatientID,
                        PatientTypeId = request.PatientTypeID,
                        DoctorScheduleId = request.DoctorScheduleID,
                        RoomId = request.RoomId,
                        Active = request.Active,
                        PaymentMethodId = request.PaymentMethodId,
                        CardNumber = request.CardNumber,
                        ParentId = request.ParentID,
                        Type = request.Type,
                        CreationDate = DateTime.Now,
                    };
                    _unitOfWork.MedicalReservations.Add(reservation);
                    _unitOfWork.Complete();
                    lastId = reservation.Id;
                    nextSerial++;
                }

                response.Result = true;
                response.ID = lastId;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponse MoveReservationListToAnotherSchedule(MoveReservationListToAnotherScheduleRequest request)
        {
            var response = new BaseResponse();
            try
            {
                var newSchedule = _unitOfWork.DoctorSchedules.GetById(request.NewScheduleID);
                if (newSchedule == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Target schedule not found" });
                    return response;
                }

                var ids = request.ReservationsWithSerialList.Select(r => r.ReservationID).ToList();
                var reservations = _unitOfWork.MedicalReservations.FindAll(r => ids.Contains(r.Id)).ToList();
                foreach (var reservation in reservations)
                {
                    var withSerial = request.ReservationsWithSerialList.First(r => r.ReservationID == reservation.Id);
                    reservation.DoctorScheduleId = request.NewScheduleID;
                    // A reservation's Room/Doctor always mirror its current
                    // schedule's — they drifted stale here until this fix.
                    reservation.RoomId = newSchedule.RoomId;
                    reservation.DoctorId = newSchedule.DoctorId;
                    reservation.Serial = withSerial.Serial;
                    reservation.ReservationDate = request.NewReservationDate;
                    _unitOfWork.MedicalReservations.Update(reservation);
                }
                _unitOfWork.Complete();

                response.Result = true;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponse CancelMedicalReservation(long id)
        {
            var response = new BaseResponse();
            try
            {
                var reservation = _unitOfWork.MedicalReservations.GetById(id);
                if (reservation == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Reservation not found" });
                    return response;
                }

                reservation.Active = false;
                _unitOfWork.MedicalReservations.Update(reservation);
                _unitOfWork.Complete();

                response.Result = true;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponse MoveReservationsToAnotherDoctor(MoveReservationsToAnotherDoctorRequest request)
        {
            var response = new BaseResponse();
            try
            {
                var reservations = _unitOfWork.MedicalReservations.FindAll(r =>
                    r.DoctorScheduleId == request.DoctorScheduleId &&
                    r.DoctorId == request.OldDoctoreID &&
                    r.ReservationDate.Date >= request.From.Date &&
                    r.ReservationDate.Date <= request.To.Date)
                    .ToList();

                foreach (var reservation in reservations)
                {
                    reservation.DoctorId = request.NewDoctorID;
                    _unitOfWork.MedicalReservations.Update(reservation);
                }
                _unitOfWork.Complete();

                response.Result = true;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        private static T Fail<T>(T response, Exception ex) where T : BaseResponse
        {
            response.Result = false;
            response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
            return response;
        }
    }
}
