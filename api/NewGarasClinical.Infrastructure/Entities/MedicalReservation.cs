namespace NewGarasClinical.Infrastructure.Entities
{
    public class MedicalReservation
    {
        public long Id { get; set; }
        public long DoctorId { get; set; }
        public long DoctorScheduleId { get; set; }
        public int RoomId { get; set; }
        public int Serial { get; set; }
        public long PatientId { get; set; }
        public DateTime ReservationDate { get; set; }
        public int? PatientTypeId { get; set; }
        public bool Active { get; set; } = true;
        public long? ParentId { get; set; }
        public int? PaymentMethodId { get; set; }
        public string CardNumber { get; set; }

        /// <summary>The moment the booking was made (and the cash fee taken).
        /// The daily treasury counts a booking in the drawer that was open at
        /// this time. Null for bookings made before this column existed.</summary>
        public DateTime? CreationDate { get; set; }

        /// <summary>"Examination" | "Consultation" | "Addons" | "Return" — see
        /// MedicalReservationType in the web frontend's reservations.ts.</summary>
        public string Type { get; set; }

        public virtual Patient Patient { get; set; }
        public virtual DoctorSchedule DoctorSchedule { get; set; }
    }
}
