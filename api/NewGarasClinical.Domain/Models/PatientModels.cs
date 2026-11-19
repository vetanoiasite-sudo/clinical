using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Models
{
    /// <summary>POST /Medical/AddClientPatientInfo body.</summary>
    public class AddClientPatientInfoRequest
    {
        public string ClientName { get; set; }
        public int? salesPersonID { get; set; }
        public string Email { get; set; }
        public string ClientMobile { get; set; }
        public string IdentityNumber { get; set; }
        public int? NationalityId { get; set; }
        public string Gender { get; set; }
        public DateTime? BirthDate { get; set; }
    }

    /// <summary>POST /Medical/UpdatePatientInfo body — this project's own
    /// addition (no confirmed real-app equivalent), added for the Patients
    /// management screen so a registered patient's details can be fixed up
    /// after the fact instead of only ever being set once at creation.</summary>
    public class UpdatePatientInfoRequest
    {
        public long Id { get; set; }
        public string ClientName { get; set; }
        public string Email { get; set; }
        public string ClientMobile { get; set; }
        public string IdentityNumber { get; set; }
        public int? NationalityId { get; set; }
        public string Gender { get; set; }
        public DateTime? BirthDate { get; set; }
    }

    public class PatientListData
    {
        public List<PatientRowVM> PatientList { get; set; } = new List<PatientRowVM>();
    }

    public class PatientRowVM
    {
        public string Id { get; set; }
        public string ClientName { get; set; }
        public string ClientMobile { get; set; }
        public string Email { get; set; }
        public string IdentityNumber { get; set; }
        public string NationalityId { get; set; }
        public string NationalityName { get; set; }
        public string Gender { get; set; }
        public string BirthDate { get; set; }
    }
}
