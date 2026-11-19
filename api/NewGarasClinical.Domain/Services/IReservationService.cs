using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Services
{
    public interface IReservationService
    {
        BaseResponseWithDataAndHeader<MedicalReservationListData> GetMedicalReservationList(
            long? doctorId, DateTime? startDate, DateTime? endDate, long? doctorScheduleId, int? serial,
            long? patientId, int? room, int? specialtyId, string reservationTypes, long? parentId,
            int? currentPage, int? numberOfItemsPerPage);

        BaseResponseWithData<List<int>> GetListOfSerialReserved(long? doctorId, long? doctorScheduleId, DateTime? dayDate);

        /// <summary>`numberOfTickets` &gt; 1 books that many sequential "park"
        /// reservations in one call (the real app sends it as a header, not a
        /// body field, for POST AddMedicalReservation).</summary>
        PostResponseModel AddMedicalReservation(AddMedicalReservationRequest request, int? numberOfTickets);

        BaseResponse MoveReservationListToAnotherSchedule(MoveReservationListToAnotherScheduleRequest request);

        /// <summary>Not a confirmed real endpoint — soft-cancels (Active=false),
        /// freeing its serial for reuse by the AddMedicalReservation algorithm.</summary>
        BaseResponse CancelMedicalReservation(long id);
        BaseResponse MoveReservationsToAnotherDoctor(MoveReservationsToAnotherDoctorRequest request);
    }
}
