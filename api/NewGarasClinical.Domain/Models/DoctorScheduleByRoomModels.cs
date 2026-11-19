namespace NewGarasClinical.Domain.Models
{
    /// <summary>Exact shape `DoctorScheduleByRoomModel.fromJson` expects
    /// (lib/DataAccessLayer/model/doctor_schedule/doctor_schedule_by_room_model.dart
    /// in D:\garasApp\garas-app-flutter) — field names/casing are load-bearing,
    /// not stylistic: "Id" (not "ID") on the room, "consultationPrice" lower-c.</summary>
    public class DoctorScheduleByRoomData
    {
        public List<RoomWithSchedulesVM> Rooms { get; set; } = new List<RoomWithSchedulesVM>();
    }

    public class RoomWithSchedulesVM
    {
        public string Id { get; set; }
        public string Name { get; set; }
        public List<ScheduleByRoomVM> Schedules { get; set; } = new List<ScheduleByRoomVM>();
    }

    public class ScheduleByRoomVM
    {
        public string Id { get; set; }
        public string DoctorId { get; set; }
        public string DoctorName { get; set; }
        public string SpecialityId { get; set; }
        public string SpecialityName { get; set; }
        public string SpecialityNameAr { get; set; }
        public string Capacity { get; set; }
        public string ExaminationPrice { get; set; }
        public string consultationPrice { get; set; }
        public string IntervalFrom { get; set; }
        public string IntervalTo { get; set; }
        public string StartDate { get; set; }
        public string EndDate { get; set; }
        public string WeekdayId { get; set; }
        public string WeekdayName { get; set; }
        public string PercentageTypeId { get; set; }
        public string PercentageTypeName { get; set; }
        public string DoctorStatusId { get; set; }
        public string DoctorStatusName { get; set; }
        public string HoldQuantity { get; set; }
    }
}
