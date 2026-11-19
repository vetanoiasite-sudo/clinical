namespace NewGarasClinical.Infrastructure.Entities
{
    /// <summary>
    /// Scoped-down user record — only the fields CreateDoctorUser
    /// (D:\garasApp\garas-app-flutter Medical/CreateDoctorUser) actually sends.
    /// Every user created through that endpoint is treated as a doctor.
    /// </summary>
    public class User
    {
        public long Id { get; set; }
        public string FirstName { get; set; }
        public string ArFirstName { get; set; }
        public string MiddleName { get; set; }
        public string ArMiddleName { get; set; }
        public string LastName { get; set; }
        public string ArLastName { get; set; }
        public string Email { get; set; }
        public string Mobile { get; set; }
        public bool Active { get; set; } = true;
        public string Photo { get; set; }
        public string Gender { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string LandLine { get; set; }
        public int? NationalityId { get; set; }
        public int? BranchId { get; set; }
        public int? DepartmentId { get; set; }
        public int? TeamId { get; set; }
        public int? JobTitleId { get; set; }
        public int? GroupId { get; set; }
        /// <summary>Doctor's own specialty, set once when the doctor is added —
        /// separate from DoctorSchedule.SpecialityId (which stays per-schedule
        /// and still free to pick anything), this is just the default the
        /// schedule-add form prefills from.</summary>
        public int? SpecialityId { get; set; }
        /// <summary>Doctor's own default percentage/commission type — same
        /// idea as SpecialityId: set once at Add Doctor time, prefilled (not
        /// re-asked) on every schedule added for them.</summary>
        public int? PercentageTypeId { get; set; }
        public bool IsDeleted { get; set; } = false;
        public string Password { get; set; }

        /// <summary>Single role name, matching the web frontend's `Role` union
        /// (clinic_admin/clinic_accountant/clinic_staff/reader) — see
        /// C:\projects\Hospital Clinical\web\lib\types.ts. Real multi-role
        /// support is out of scope for this slice.</summary>
        // Least-privilege fallback — every real creation path (seed data,
        // CreateDoctorUser) sets this explicitly; "reader" only matters if
        // some future path forgets to.
        public string RoleName { get; set; } = "reader";

        public virtual ICollection<UserSession> UserSessions { get; set; } = new List<UserSession>();
        public virtual ICollection<DoctorSchedule> DoctorSchedules { get; set; } = new List<DoctorSchedule>();
    }
}
