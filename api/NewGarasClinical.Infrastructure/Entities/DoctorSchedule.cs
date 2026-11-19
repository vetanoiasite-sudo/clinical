namespace NewGarasClinical.Infrastructure.Entities
{
    public class DoctorSchedule
    {
        public long Id { get; set; }
        public long DoctorId { get; set; }
        public int RoomId { get; set; }
        public int? SpecialityId { get; set; }
        public int? WeekDayId { get; set; }
        public int? PercentageTypeId { get; set; }
        public int? StatusId { get; set; }

        public int Capacity { get; set; }
        public decimal ExaminationPrice { get; set; }
        public decimal ConsultationPrice { get; set; }

        /// <summary>Stored as "HH:mm:ss" — same literal format the real
        /// Flutter client sends/parses (see daily_calendar.dart's _parseTime).</summary>
        public string IntervalFrom { get; set; }
        public string IntervalTo { get; set; }

        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public int? HoldQuantity { get; set; }
        public string Period { get; set; }
        public int? BranchId { get; set; }

        public virtual Room Room { get; set; }
        public virtual User Doctor { get; set; }
        public virtual Speciality Speciality { get; set; }
        public virtual WeekDay WeekDay { get; set; }
        public virtual PercentageType PercentageType { get; set; }
        public virtual DoctorScheduleStatus Status { get; set; }
    }
}
