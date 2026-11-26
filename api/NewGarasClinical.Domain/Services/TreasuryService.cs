using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

namespace NewGarasClinical.Domain.Services
{
    public class TreasuryService : ITreasuryService
    {
        private readonly IUnitOfWork _unitOfWork;

        public TreasuryService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        /// <summary>Examination/Consultation price off the reservation's own
        /// schedule — Addons/Return default to 0 (inventory pricing is out of
        /// scope for this slice, see the project's own README on Addons).</summary>
        private decimal AmountOf(MedicalReservation r, Dictionary<long, DoctorSchedule> schedulesById)
        {
            if (!schedulesById.TryGetValue(r.DoctorScheduleId, out var schedule)) return 0;
            return r.Type switch
            {
                "Examination" => schedule.ExaminationPrice,
                "Consultation" => schedule.ConsultationPrice,
                _ => 0,
            };
        }

        /// <summary>For a booking made before booking times were recorded
        /// (CreationDate null): the drawer that owns it is the LATEST one opened
        /// on or before its visit day and still open at some point that day —
        /// so each old booking lands in exactly one drawer, never two.</summary>
        private static long? LegacyOwner(DateTime day, List<DailyTreasury> treasuries)
        {
            return treasuries
                .Where(x => x.CreationDate.Date <= day && (x.ClosingDate ?? DateTime.Now).Date >= day)
                .OrderByDescending(x => x.CreationDate)
                .Select(x => (long?)x.Id)
                .FirstOrDefault();
        }

        private TreasuryRowVM ToRow(DailyTreasury t, Dictionary<int, string> posNames, Dictionary<long, string> userNames,
            List<MedicalReservation> allReservations, Dictionary<long, DoctorSchedule> schedulesById, List<DailyTreasury> allTreasuries)
        {
            var periodEnd = t.ClosingDate ?? DateTime.Now;
            // Bug fixed here: a cancelled reservation (Active=false) was
            // still counted toward the register's expected total — cancelling
            // a booking never reduced what the treasury thought it should
            // have collected.
            // A fee belongs to the drawer that was open when the booking was
            // made (cash is taken at booking time) — NOT to the visit's date.
            // Matching on ReservationDate missed same-day bookings (stored at
            // midnight, before the opening time), and matching by calendar day
            // counted bookings made before the drawer opened, bookings counted
            // twice across two drawers on the same day, and old/demo bookings.
            var reservationAmount = allReservations
                .Where(r => r.Active && (r.CreationDate.HasValue
                    ? r.CreationDate.Value >= t.CreationDate && r.CreationDate.Value <= periodEnd
                    // Older bookings with no recorded time: count by visit day.
                    : LegacyOwner(r.ReservationDate.Date, allTreasuries) == t.Id))
                .Sum(r => AmountOf(r, schedulesById));
            var totalReceipts = (t.OpeningBalance ?? 0) + reservationAmount;

            return new TreasuryRowVM
            {
                Id = t.Id.ToString(),
                PosNumberId = t.PosNumberId.ToString(),
                PosNumberName = posNames.TryGetValue(t.PosNumberId, out var n) ? n : "",
                IsOpeningBalance = t.IsOpeningBalance,
                OpeningBalance = t.OpeningBalance,
                ClosingBalance = t.ClosingBalance,
                TotalReceipts = totalReceipts,
                ReservationAmount = reservationAmount,
                Difference = t.ClosingBalance.HasValue ? t.ClosingBalance.Value - totalReceipts : null,
                CreatedByName = userNames.TryGetValue(t.CreatedById, out var un) ? un : "",
                CreationDate = t.CreationDate.ToString("yyyy-MM-dd HH:mm"),
                ClosingDate = t.ClosingDate?.ToString("yyyy-MM-dd HH:mm") ?? "",
            };
        }

        public PostResponseModel OpenTreasury(AddMedicalOpenBalanceRequest request, long createdById)
        {
            var response = new PostResponseModel();
            try
            {
                if (!_unitOfWork.PosNumbers.Any(p => p.Id == request.PosNumberId))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "POS number not found" });
                    return response;
                }

                // Bug fixed here: nothing stopped a second treasury being
                // opened for a POS that already has one open (no closing
                // balance yet), leaving two overlapping "open" periods.
                if (_unitOfWork.DailyTreasuries.Any(t => t.PosNumberId == request.PosNumberId && t.IsOpeningBalance && t.ClosingBalance == null))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "This POS already has an open treasury" });
                    return response;
                }

                var treasury = new DailyTreasury
                {
                    PosNumberId = request.PosNumberId,
                    IsOpeningBalance = true,
                    OpeningBalance = request.OpeningBalance,
                    CreatedById = createdById,
                    CreationDate = DateTime.Now,
                };
                _unitOfWork.DailyTreasuries.Add(treasury);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = treasury.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponse CloseTreasury(AddMedicalClosingBalanceRequest request)
        {
            var response = new BaseResponse();
            try
            {
                var treasury = _unitOfWork.DailyTreasuries.GetById(request.ID);
                if (treasury == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Treasury record not found" });
                    return response;
                }
                // Bug fixed here: closing an already-closed treasury silently
                // overwrote the original ClosingBalance/ClosingDate, losing
                // the real close record.
                if (treasury.ClosingBalance != null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "This treasury is already closed" });
                    return response;
                }

                treasury.ClosingBalance = request.ClosingBalance;
                treasury.ClosingDate = DateTime.Now;
                _unitOfWork.DailyTreasuries.Update(treasury);
                _unitOfWork.Complete();

                response.Result = true;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<TreasuryRowVM> GetLastTreasury(int? posNumberId)
        {
            var response = new BaseResponseWithData<TreasuryRowVM>();
            try
            {
                var last = _unitOfWork.DailyTreasuries
                    .FindAll(t => !posNumberId.HasValue || t.PosNumberId == posNumberId)
                    .OrderByDescending(t => t.CreationDate)
                    .FirstOrDefault();

                response.Result = true;
                response.Data = last == null ? null : ToRow(last, PosNames(), UserNames(), AllReservations(), SchedulesById(), AllTreasuries());
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithDataAndHeader<List<TreasuryRowVM>> GetTreasuryHistory(int? posNumberId, DateTime? from, DateTime? to, int? currentPage, int? numberOfItemsPerPage)
        {
            var response = new BaseResponseWithDataAndHeader<List<TreasuryRowVM>> { Data = new List<TreasuryRowVM>() };
            try
            {
                var paged = _unitOfWork.DailyTreasuries.FindAllPaging(t =>
                    (!posNumberId.HasValue || t.PosNumberId == posNumberId) &&
                    (!from.HasValue || t.CreationDate.Date >= from.Value.Date) &&
                    (!to.HasValue || t.CreationDate.Date <= to.Value.Date),
                    currentPage, numberOfItemsPerPage);

                var posNames = PosNames();
                var userNames = UserNames();
                var reservations = AllReservations();
                var schedulesById = SchedulesById();
                var treasuries = AllTreasuries();

                response.Result = true;
                response.Data = paged.Select(t => ToRow(t, posNames, userNames, reservations, schedulesById, treasuries)).ToList();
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

        public PostResponseModel AddPosNumber(AddPosNumberRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                if (string.IsNullOrWhiteSpace(request.POSNumber))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "POSNumber is required" });
                    return response;
                }

                var pos = new Infrastructure.Entities.PosNumber { Number = request.POSNumber.Trim() };
                _unitOfWork.PosNumbers.Add(pos);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = pos.Id;
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        public BaseResponseWithData<List<PosNumberDdlItem>> GetPosNumberDdl()
        {
            var response = new BaseResponseWithData<List<PosNumberDdlItem>>();
            try
            {
                response.Result = true;
                response.Data = _unitOfWork.PosNumbers.GetAll()
                    .Select(p => new PosNumberDdlItem { ID = p.Id.ToString(), Name = p.Number })
                    .ToList();
                return response;
            }
            catch (Exception ex)
            {
                return Fail(response, ex);
            }
        }

        private Dictionary<int, string> PosNames() => _unitOfWork.PosNumbers.GetAll().ToDictionary(p => p.Id, p => p.Number);
        private Dictionary<long, string> UserNames() => _unitOfWork.Users.GetAll().ToDictionary(u => u.Id, u => $"{u.FirstName} {u.LastName}".Trim());
        private List<MedicalReservation> AllReservations() => _unitOfWork.MedicalReservations.GetAll().ToList();
        private List<DailyTreasury> AllTreasuries() => _unitOfWork.DailyTreasuries.GetAll().ToList();
        private Dictionary<long, DoctorSchedule> SchedulesById() => _unitOfWork.DoctorSchedules.GetAll().ToDictionary(s => s.Id, s => s);

        private static T Fail<T>(T response, Exception ex) where T : BaseResponse
        {
            response.Result = false;
            response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
            return response;
        }
    }
}
