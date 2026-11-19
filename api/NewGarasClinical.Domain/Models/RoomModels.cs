namespace NewGarasClinical.Domain.Models
{
    /// <summary>`DoctorScheduleAllRoomListModel.fromJson` shape — Data.DoctorRoomsList,
    /// each item {Id, Name, Active}. Different shape from the DDL (DDLList/{Name,ID}).</summary>
    public class DoctorRoomListData
    {
        public List<RoomDdlItemVM> DoctorRoomsList { get; set; } = new List<RoomDdlItemVM>();
    }

    public class RoomDdlItemVM
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public bool Active { get; set; }
        /// <summary>Additive — the room's own equipped specialty, if any.</summary>
        public int? SpecialityId { get; set; }
        public string SpecialityName { get; set; }
        public string SpecialityNameAr { get; set; }
    }

    /// <summary>POST /Medical/DoctorRoom/AddDoctorRoom body.</summary>
    public class AddRoomRequest
    {
        public string Name { get; set; }
        public int? SpecialityId { get; set; }
    }

    /// <summary>POST /Medical/DoctorRoom/UpdateDoctorRoom body — note "Id", not "ID".</summary>
    public class UpdateRoomRequest
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public bool Active { get; set; }
        public int? SpecialityId { get; set; }
    }

    /// <summary>POST /Admin/AddEditTeamIndex body — a generic cross-module Admin
    /// endpoint; DepartmentID="2" means "clinical/medical" within the shared
    /// Team concept. Lowercase active/description confirmed real (see the web
    /// frontend's specialties.ts header comment).</summary>
    public class AddEditTeamIndexRequest
    {
        public string DepartmentID { get; set; }
        public string Name { get; set; }
        public string NameAr { get; set; }
        public bool active { get; set; }
        public string description { get; set; }
    }
}
