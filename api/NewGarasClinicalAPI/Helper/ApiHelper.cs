using System.Web;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Helper;
using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinicalAPI.Helper
{
    /// <summary>Copy of Garas-Transportation-API's Helper.ValidateHeader — same two
    /// checks (CompanyName allow-list, then UserToken -> active UserSession),
    /// same error codes (Err-P200 / Err-P2 / Err10).</summary>
    public class ApiHelper
    {
        public HeaderValidatorOutput ValidateHeader(IHeaderDictionary headers, ClinicalDbContext context)
        {
            var result = new HeaderValidatorOutput();
            try
            {
                var companyName = headers["CompanyName"].ToString();
                var validator = new ValidateCompanyName();
                if (!validator.ValidateInput(companyName))
                {
                    result.Result = false;
                    result.Errors.Add(new Error { ErrorCode = "Err-P200", ErrorMSG = "Invalid Company Name" });
                    return result;
                }
                result.CompanyName = companyName.Trim().ToLower();

                var userToken = headers["UserToken"].ToString();
                if (string.IsNullOrEmpty(userToken))
                {
                    result.Result = false;
                    result.Errors.Add(new Error { ErrorCode = "Err-P2", ErrorMSG = "Invalid Token, Please Login again" });
                    return result;
                }

                var decoded = HttpUtility.UrlDecode(userToken);
                var decrypted = Encrypt_Decrypt.Decrypt(decoded, AppConstants.EncryptionKey);
                if (!long.TryParse(decrypted, out var sessionId))
                {
                    result.Result = false;
                    result.Errors.Add(new Error { ErrorCode = "Err-P2", ErrorMSG = "Invalid Token, Please Login again" });
                    return result;
                }

                var session = context.UserSessions.FirstOrDefault(s => s.Id == sessionId && s.Active && s.EndDate > DateTime.Now);
                if (session == null)
                {
                    result.Result = false;
                    result.Errors.Add(new Error { ErrorCode = "Err-P2", ErrorMSG = "Invalid Token, Please Login again" });
                    return result;
                }

                result.Result = true;
                result.UserId = session.UserId;
                result.RoleName = context.Users.Where(u => u.Id == session.UserId).Select(u => u.RoleName).FirstOrDefault()?.Trim().ToLower() ?? "";
                return result;
            }
            catch (Exception ex)
            {
                result.Result = false;
                result.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
                return result;
            }
        }

        /// <summary>This project's own permission model (see
        /// C:\projects\Hospital Clinical\web\lib\types.ts's `matrix` — the
        /// real old app had no real role gating at all, so this is a fresh
        /// proposal, not a port). Mutates `validation` in place (Result=false
        /// + an Err-P3 error) when the role lacks the permission, so callers
        /// keep the existing two-line "validate then check Result" pattern.</summary>
        private static readonly Dictionary<string, string[]> PermissionRoles = new()
        {
            ["manage.schedule"] = new[] { "clinic_admin" },
            ["manage.treasury"] = new[] { "clinic_admin", "clinic_accountant" },
            ["register.patients"] = new[] { "clinic_admin", "clinic_staff" },
            ["view.adminScreens"] = new[] { "clinic_admin", "clinic_accountant", "clinic_staff" },
        };

        public void RequirePermission(HeaderValidatorOutput validation, string permission)
        {
            if (!validation.Result) return;
            var allowed = PermissionRoles.TryGetValue(permission, out var roles) && roles.Contains(validation.RoleName);
            if (!allowed)
            {
                validation.Result = false;
                validation.Errors.Add(new Error { ErrorCode = "Err-P3", ErrorMSG = $"Forbidden — role '{validation.RoleName}' lacks '{permission}'" });
            }
        }
    }
}
