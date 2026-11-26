namespace NewGarasClinical.Domain.Models
{
    /// <summary>`GetMedicalReservationListModel.fromJson` shape — Data.MedicalReservationList,
    /// row id is "ID" (all caps), confirmed from the web frontend's reservations.ts.</summary>
    public class MedicalReservationListData
    {
        public List<ReservationRowVM> MedicalReservationList { get; set; } = new List<ReservationRowVM>();
    }

    public class ReservationRowVM
    {
        public string ID { get; set; }
        public string DoctorID { get; set; }
        public string DoctorScheduleID { get; set; }
        public string Room { get; set; }
        public int Serial { get; set; }
        public string PatientID { get; set; }
        public string PatientName { get; set; }
        public string ReservationDate { get; set; }
        public string PatientTypeID { get; set; }
        public bool Active { get; set; }
        public string ParentID { get; set; }

        // Added for the patient visit history (follow-up): who the patient
        // saw, in which specialty/room, what kind of visit, and the fee.
        public string DoctorName { get; set; }
        public string SpecialtyName { get; set; }
        public string SpecialtyNameAr { get; set; }
        public string RoomName { get; set; }
        public string Type { get; set; }
        public decimal Amount { get; set; }
    }

    /// <summary>POST /Medical/AddMedicalReservation body.</summary>
    public class AddMedicalReservationRequest
    {
        public long DoctorID { get; set; }
        public int Serial { get; set; }
        public DateTime ReservationDate { get; set; }
        public long PatientID { get; set; }
        public int? PatientTypeID { get; set; }
        public long DoctorScheduleID { get; set; }
        public int RoomId { get; set; }
        public bool Active { get; set; } = true;
        public int? PaymentMethodId { get; set; }
        public string CardNumber { get; set; }
        public long? ParentID { get; set; }
        public string Type { get; set; }
    }

    public class MoveReservationWithSerial
    {
        public long ReservationID { get; set; }
        public int Serial { get; set; }
    }

    public class MoveReservationListToAnotherScheduleRequest
    {
        public List<MoveReservationWithSerial> ReservationsWithSerialList { get; set; } = new List<MoveReservationWithSerial>();
        public long OldScheduleID { get; set; }
        public long NewScheduleID { get; set; }
        public DateTime NewReservationDate { get; set; }
    }

    /// <summary>POST /Medical/MoveReservationsToAnotherDoctor — "OldDoctoreID" is
    /// a confirmed real typo in the actual API, replicated deliberately.</summary>
    public class MoveReservationsToAnotherDoctorRequest
    {
        public long OldDoctoreID { get; set; }
        public long NewDoctorID { get; set; }
        public DateTime From { get; set; }
        public DateTime To { get; set; }
        public long DoctorScheduleId { get; set; }
    }
}
