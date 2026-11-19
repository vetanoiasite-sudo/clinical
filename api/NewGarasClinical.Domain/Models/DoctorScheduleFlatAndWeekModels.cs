namespace NewGarasClinical.Domain.Models
{
    /// <summary>`DoctorScheduleDTO.fromJson` (doctor_schedule_model.dart) —
    /// the flat list under Data.DoctorScheduleDTO used by the Move
    /// Reservations dialog's target-schedule picker. A single status pair
    /// only (StatusID/StatusName), and NO room name field — only RoomId
    /// (the real app itself shows this id in the room-name slot).</summary>
    public class FlatScheduleData
    {
        public List<FlatScheduleVM> DoctorScheduleDTO { get; set; } = new();
    }

    public class FlatScheduleVM
    {
        public string ID { get; set; }
        public string DoctorID { get; set; }
        public string DoctorName { get; set; }
        public string Capacity { get; set; }
        public string IntervalFrom { get; set; }
        public string IntervalTo { get; set; }
        public string ConsultationPrice { get; set; }
        public string StatusID { get; set; }
        public string StatusName { get; set; }
        public string StartDate { get; set; }
        public string EndDate { get; set; }
        public string RoomId { get; set; }
        public string PercentageTypeID { get; set; }
        public string PercentageTypeName { get; set; }
        public string ExaminationPrice { get; set; }
        public string SpecialityID { get; set; }
        public string SpecialityName { get; set; }
        public string SpecialityNameAr { get; set; }
        public string WeekDayID { get; set; }
        public string WeekDayName { get; set; }
        public string HoldQuantity { get; set; }
    }

    /// <summary>`doctor_schedule_by_week_model.dart` — Data is the array
    /// itself (no wrapper key), one row per doctor+speciality, each with a
    /// day-by-day slot list.</summary>
    public class WeekScheduleRowVM
    {
        public string DoctorName { get; set; }
        public string DoctorSpecialityID { get; set; }
        public string DoctorSpecialityName { get; set; }
        public string DoctorSpecialityNameAr { get; set; }
        public List<WeekScheduleDayVM> schedulaDaysList { get; set; } = new();
    }

    public class WeekScheduleDayVM
    {
        public string DayDate { get; set; }
        public List<WeekScheduleSlotVM> ScheduleList { get; set; } = new();
    }

    public class WeekScheduleSlotVM
    {
        public string ID { get; set; }
        public string DateFrom { get; set; }
        public string DateTo { get; set; }
        public string IntervalFrom { get; set; }
        public string IntervalTo { get; set; }
        public string Capacity { get; set; }
        public string WeekDayID { get; set; }
        public string DayName { get; set; }
        public string BranchID { get; set; }
        public string BranchName { get; set; }
    }
}
