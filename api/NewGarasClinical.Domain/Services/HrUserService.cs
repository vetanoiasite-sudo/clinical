using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

namespace NewGarasClinical.Domain.Services
{
    /// <summary>Backs `GET /HrUser/GetHrUserListDDl` — the real app's actual
    /// doctor picker (traced from DialogsProvider.fetchHrUsersList). Every User
    /// in this slice is a doctor (see CreateDoctorUser), so DoctorSpecialtyId
    /// filters by the specialty of that doctor's OWN schedules.</summary>
    public class HrUserService : IHrUserService
    {
        private readonly IUnitOfWork _unitOfWork;

        public HrUserService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        public BaseResponseWithDataAndHeader<HrUserListData> GetHrUserListDdl(int? doctorSpecialtyId, string searchKey, int? currentPage, int? numberOfItemsPerPage)
        {
            var response = new BaseResponseWithDataAndHeader<HrUserListData> { Data = new HrUserListData() };
            try
            {
                var doctorIds = doctorSpecialtyId.HasValue
                    ? _unitOfWork.DoctorSchedules.FindAll(s => s.SpecialityId == doctorSpecialtyId).Select(s => s.DoctorId).ToHashSet()
                    : null;

                var paged = _unitOfWork.Users.FindAllPaging(u =>
                    u.Active && !u.IsDeleted &&
                    (doctorIds == null || doctorIds.Contains(u.Id)) &&
                    (string.IsNullOrEmpty(searchKey) || (u.FirstName + " " + u.LastName).Contains(searchKey)),
                    currentPage, numberOfItemsPerPage);

                var specialtyNames = _unitOfWork.Specialities.GetAll().ToDictionary(s => s.Id, s => s.Name);
                var percentageTypeNames = _unitOfWork.PercentageTypes.GetAll().ToDictionary(p => p.Id, p => p.Name);

                response.Result = true;
                response.Data.HrUserLists = paged.Select(u =>
                {
                    var en = $"{u.FirstName} {u.LastName}".Trim();
                    var ar = $"{u.ArFirstName} {u.ArLastName}".Trim();
                    return new HrUserListItemVM
                    {
                        Id = u.Id.ToString(),
                        // Kept as two separate fields (not folded together)
                        // so the frontend can show whichever matches the
                        // current UI language instead of both at once.
                        Name = en,
                        NameAr = string.IsNullOrWhiteSpace(ar) ? null : ar,
                        ImgPath = u.Photo,
                        SpecialityId = u.SpecialityId?.ToString(),
                        SpecialityName = u.SpecialityId.HasValue && specialtyNames.TryGetValue(u.SpecialityId.Value, out var n) ? n : null,
                        PercentageTypeId = u.PercentageTypeId?.ToString(),
                        PercentageTypeName = u.PercentageTypeId.HasValue && percentageTypeNames.TryGetValue(u.PercentageTypeId.Value, out var pn) ? pn : null,
                    };
                }).ToList();
                response.PaginationHeader = new PaginationHeader
                {
                    CurrentPage = paged.CurrentPage,
                    ItemsPerPage = paged.PageSize,
                    TotalItems = paged.TotalCount,
                    TotalPages = paged.TotalPages,
                };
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
