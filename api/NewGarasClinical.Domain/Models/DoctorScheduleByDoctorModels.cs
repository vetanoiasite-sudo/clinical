namespace NewGarasClinical.Domain.Models
{
    /// <summary>`get_doctor_schedule_by_doctor_model.dart` shape —
    /// Data.DoctorList:[{DoctorName, DoctorScheduleList:[...]}]. Field casing
    /// here is a THIRD convention, different from both the by-room shape and
    /// each other: ID/DoctorID/SpecialityID all-caps, RoomId lowercase-d,
    /// WeekDayID two words + caps, ConsultationPrice capitalised, and BOTH
    /// StatusID/StatusName and DoctorStatusId/DoctorStatusName are present.</summary>
    public class DoctorScheduleByDoctorData
    {
        public List<DoctorGroupVM> DoctorList { get; set; } = new List<DoctorGroupVM>();
    }

    public class DoctorGroupVM
    {
        public string DoctorName { get; set; }
        public List<ScheduleByDoctorVM> DoctorScheduleList { get; set; } = new List<ScheduleByDoctorVM>();
    }

    public class ScheduleByDoctorVM
    {
        public string ID { get; set; }
        public string DoctorID { get; set; }
        public string DoctorName { get; set; }
        public string SpecialityID { get; set; }
        public string SpecialityName { get; set; }
        public string SpecialityNameAr { get; set; }
        public string StatusID { get; set; }
        public string StatusName { get; set; }
        public string DoctorStatusId { get; set; }
        public string DoctorStatusName { get; set; }
        public string RoomId { get; set; }
        public string RoomName { get; set; }
        public string WeekDayID { get; set; }
        public string WeekDayName { get; set; }
        public string HoldQuantity { get; set; }
        public string Capacity { get; set; }
        public string ExaminationPrice { get; set; }
        public string ConsultationPrice { get; set; }
        public string PercentageTypeID { get; set; }
        public string PercentageTypeName { get; set; }
        public string IntervalFrom { get; set; }
        public string IntervalTo { get; set; }
        public string StartDate { get; set; }
        public string EndDate { get; set; }
    }
}
