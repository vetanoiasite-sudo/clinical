using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Models
{
    /// <summary>POST /User/login body (CompanyName travels as a header, like every
    /// other call).</summary>
    public class LoginRequest
    {
        public string Email { get; set; }
        public string Password { get; set; }
    }

    public class LoginRole
    {
        public int RoleID { get; set; }
        public string RoleName { get; set; }
    }

    public class LoginGroup
    {
        public int GroupID { get; set; }
        public string GroupName { get; set; }
    }

    public class LoginSpeciality
    {
        public string ID { get; set; }
        public string Name { get; set; }
    }

    /// <summary>Every key `UserData.fromJson` (user_data_model.dart, the real
    /// Flutter app) reads — field names here are an EXACT, deliberate match
    /// to that file's JSON keys, typos included ("Jobtitle" not "JobTitle",
    /// "EmplyeeId" not "EmployeeId") since PropertyNamingPolicy=null
    /// serializes these names verbatim. `Data` is the plain token string,
    /// just like the simplified version — the web frontend's AuthContext.tsx
    /// only ever read Data/UserID/Name/UserName/RoleList; everything else
    /// here exists purely for a real Flutter client.</summary>
    public class LoginResponse : BaseResponse
    {
        public string Data { get; set; }
        public string UserID { get; set; }
        public string UserImageURL { get; set; }
        public string Name { get; set; }
        public string UserName { get; set; }
        public List<LoginRole> RoleList { get; set; } = new();
        public List<LoginGroup> GroupList { get; set; } = new();
        public List<LoginSpeciality> SpecialityList { get; set; } = new();
        public string BranchName { get; set; }
        public string BranchID { get; set; }
        public string UserIDNO { get; set; }
        public string DepartmentName { get; set; }
        public string Jobtitle { get; set; }
        public string NotificationCount { get; set; }
        public string TaskCount { get; set; }
        public string CountryId { get; set; }
        public string CountryName { get; set; }
        public string CompanyImg { get; set; }
        public string CompanyInfo { get; set; }
        public string LocalCurrencyId { get; set; }
        public string LocalCurrencyName { get; set; }
        public string ClientId { get; set; }
        public string EmplyeeId { get; set; }
    }
}
