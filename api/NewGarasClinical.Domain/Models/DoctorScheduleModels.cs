namespace NewGarasClinical.Domain.Models
{
    /// <summary>POST /Medical/AddDoctorSchedule body — field names/casing are the
    /// real Flutter client's, from add_doctor_schedule.dart (speciality is sent as
    /// "TeamID", not "SpecialityID").</summary>
    public class AddDoctorScheduleRequest
    {
        public long DoctorID { get; set; }
        public int Capacity { get; set; }
        public string IntervalFrom { get; set; }
        public string IntervalTo { get; set; }
        public decimal ConsultationPrice { get; set; }
        public int? StatusID { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public int RoomId { get; set; }
        public int? PercentageTypeID { get; set; }
        public decimal ExaminationPrice { get; set; }
        public int? WeekDayID { get; set; }
        public int? TeamID { get; set; }
        public int? HoldQuantity { get; set; }
        public string Period { get; set; }
        public int? BranchID { get; set; }
    }

    /// <summary>POST /Medical/EditDoctorSchedule body.</summary>
    public class EditDoctorScheduleRequest
    {
        public long ID { get; set; }
        public int Capacity { get; set; }
        public string IntervalFrom { get; set; }
        public string IntervalTo { get; set; }
        public decimal ConsultationPrice { get; set; }
        public int? StatusID { get; set; }
        public DateTime? EndDate { get; set; }
        public int RoomId { get; set; }
        public int? PercentageTypeID { get; set; }
        public decimal ExaminationPrice { get; set; }
        public int? WeekDayID { get; set; }
        public int? HoldQuantity { get; set; }
    }
}
