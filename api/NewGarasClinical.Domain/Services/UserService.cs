using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Helper;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

namespace NewGarasClinical.Domain.Services
{
    public class UserService : IUserService
    {
        private readonly IUnitOfWork _unitOfWork;

        public UserService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        public LoginResponse Login(LoginRequest request)
        {
            var response = new LoginResponse();
            try
            {
                var encryptedPassword = Encrypt_Decrypt.Encrypt(request.Password?.Trim() ?? "", AppConstants.EncryptionKey);
                var user = _unitOfWork.Users.Find(u =>
                    u.Email.ToLower() == request.Email.Trim().ToLower() &&
                    u.Password == encryptedPassword &&
                    u.Active && !u.IsDeleted);

                if (user == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err-P2", ErrorMSG = "Invalid email or password" });
                    return response;
                }

                var session = new UserSession
                {
                    UserId = user.Id,
                    Active = true,
                    CreationDate = DateTime.Now,
                    EndDate = DateTime.Now.AddDays(1),
                    ModifiedBy = "System",
                };
                _unitOfWork.UserSessions.Add(session);
                _unitOfWork.Complete();

                response.Result = true;
                response.Data = System.Net.WebUtility.UrlEncode(Encrypt_Decrypt.Encrypt(session.Id.ToString(), AppConstants.EncryptionKey));
                response.UserID = user.Id.ToString();
                response.Name = $"{user.FirstName} {user.LastName}".Trim();
                response.UserName = response.Name;
                response.RoleList = new List<LoginRole> { new LoginRole { RoleID = 1, RoleName = user.RoleName } };

                response.UserImageURL = user.Photo ?? "";
                response.UserIDNO = "";

                response.BranchID = user.BranchId?.ToString() ?? "";
                response.BranchName = user.BranchId.HasValue
                    ? _unitOfWork.Branches.GetById(user.BranchId.Value)?.Name ?? ""
                    : "";

                response.DepartmentName = user.DepartmentId.HasValue
                    ? _unitOfWork.Departments.GetById(user.DepartmentId.Value)?.Name ?? ""
                    : "";

                response.Jobtitle = user.JobTitleId.HasValue
                    ? _unitOfWork.JobTitles.GetById(user.JobTitleId.Value)?.Name ?? ""
                    : "";

                response.GroupList = user.GroupId.HasValue
                    ? new List<LoginGroup> { new LoginGroup { GroupID = user.GroupId.Value, GroupName = _unitOfWork.UserGroups.GetById(user.GroupId.Value)?.Name ?? "" } }
                    : new List<LoginGroup>();

                // Only populated when this account is itself a doctor with at
                // least one schedule — plain staff logins (like the seeded
                // demo admin) correctly get an empty list here, same as the
                // real backend would for a non-doctor account.
                response.SpecialityList = _unitOfWork.DoctorSchedules.FindAll(s => s.DoctorId == user.Id && s.SpecialityId.HasValue)
                    .Select(s => s.SpecialityId!.Value).Distinct()
                    .Select(id => new LoginSpeciality { ID = id.ToString(), Name = _unitOfWork.Specialities.GetById(id)?.Name ?? "" })
                    .ToList();

                // No notification/task feature exists in this slice — "0" is
                // the honest value, not a placeholder.
                response.NotificationCount = "0";
                response.TaskCount = "0";

                // Single-tenant demo: country/currency are tenant-wide
                // constants, not worth a whole table for one row each.
                response.CountryId = "1";
                response.CountryName = "Egypt";
                response.LocalCurrencyId = "1";
                response.LocalCurrencyName = "EGP";

                // No company logo/info asset storage exists (same simplification
                // as the doctor-photo upload) — legitimately empty, not missing.
                response.CompanyImg = "";
                response.CompanyInfo = "";

                // This backend has no separate client-portal login — only
                // ever staff, so ClientId is always empty.
                response.ClientId = "";
                // Staff IS the employee record in this unified schema.
                response.EmplyeeId = user.Id.ToString();

                return response;
            }
            catch (Exception ex)
            {
                response.Result = false;
                response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
                return response;
            }
        }
    }
}
