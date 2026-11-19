using Microsoft.AspNetCore.Http;

namespace NewGarasClinical.Domain.Models
{
    /// <summary>POST /Medical/CreateDoctorUser, multipart/form-data — fields as sent
    /// by add_doctor_dialog.dart. Every CreateDoctorUser-created user is a doctor
    /// in this slice (no separate role table yet).</summary>
    public class CreateDoctorUserRequest
    {
        public string FirstName { get; set; }
        public string ARFirstName { get; set; }
        public string MiddleName { get; set; }
        public string ARMiddleName { get; set; }
        public string LastName { get; set; }
        public string ARLastName { get; set; }
        public string Email { get; set; }
        public string Mobile { get; set; }
        public bool? Active { get; set; }
        /// <summary>Additive — not in the real app's own contract (there, a
        /// doctor's specialty only ever lives on the schedule row), but the
        /// admin needs to set a doctor's specialty right when adding them.</summary>
        public int? SpecialityId { get; set; }
        /// <summary>Additive, same reasoning as SpecialityId — the doctor's
        /// own default percentage/commission type.</summary>
        public int? PercentageTypeId { get; set; }
        public IFormFile Photo { get; set; }
        public string Gender { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string LandLine { get; set; }
        public int? NationalityId { get; set; }
        public int? BranchID { get; set; }
        public int? DepartmentID { get; set; }
        public int? TeamId { get; set; }
        public int? JobTitleID { get; set; }
        public bool? IsDeleted { get; set; }
        public string Password { get; set; }
        public string ConfirmPass { get; set; }
    }
}
