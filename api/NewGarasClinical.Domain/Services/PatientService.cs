using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

namespace NewGarasClinical.Domain.Services
{
    public class PatientService : IPatientService
    {
        private readonly IUnitOfWork _unitOfWork;

        public PatientService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        public PostResponseModel AddClientPatientInfo(AddClientPatientInfoRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                if (string.IsNullOrWhiteSpace(request.ClientName))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "ClientName is required" });
                    return response;
                }

                // Dedup by mobile — a second "new patient" with the same
                // number returns the existing record instead of a duplicate.
                if (!string.IsNullOrWhiteSpace(request.ClientMobile))
                {
                    var existing = _unitOfWork.Patients.Find(p => !p.IsDeleted && p.ClientMobile == request.ClientMobile.Trim());
                    if (existing != null)
                    {
                        response.Result = true;
                        response.ID = existing.Id;
                        response.Message = "Existing patient with this mobile number was reused";
                        return response;
                    }
                }

                var patient = new Patient
                {
                    ClientName = request.ClientName.Trim(),
                    // Bug fixed here: stored untrimmed while the dedup lookup
                    // above compares against a trimmed value — a mobile saved
                    // with stray whitespace would never match on a later
                    // lookup, silently creating a duplicate patient.
                    ClientMobile = request.ClientMobile?.Trim(),
                    Email = request.Email,
                    IdentityNumber = request.IdentityNumber,
                    NationalityId = request.NationalityId,
                    Gender = request.Gender,
                    BirthDate = request.BirthDate,
                    SalesPersonId = request.salesPersonID,
                };
                _unitOfWork.Patients.Add(patient);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = patient.Id;
                return response;
            }
            catch (Exception ex)
            {
                response.Result = false;
                response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
                return response;
            }
        }

        public DoctorScheduleDdlResponse GetClientList(string searchKey, string clientType)
        {
            searchKey = searchKey?.Trim();
            var patients = _unitOfWork.Patients.FindAll(p => !p.IsDeleted && (string.IsNullOrEmpty(searchKey)
                || p.ClientName.Contains(searchKey) || (p.ClientMobile != null && p.ClientMobile.Contains(searchKey))));
            return new DoctorScheduleDdlResponse
            {
                Result = true,
                DDLList = patients.Select(p => new DdlItem { ID = p.Id.ToString(), Name = p.ClientName }).ToList(),
            };
        }

        /// <summary>Not a confirmed real endpoint (no equivalent list/edit
        /// screen was traced in the real app) — this project's own addition,
        /// built for the Patients management screen so registered patients
        /// can actually be viewed/corrected rather than only ever touched
        /// once at creation.</summary>
        public BaseResponseWithData<PatientListData> GetPatientList(string searchKey)
        {
            var response = new BaseResponseWithData<PatientListData> { Data = new PatientListData() };
            try
            {
                var nationalities = _unitOfWork.Nationalities.GetAll().ToDictionary(n => n.Id, n => n.Nationality1);
                var patients = _unitOfWork.Patients.FindAll(p =>
                    !p.IsDeleted && (string.IsNullOrEmpty(searchKey) || p.ClientName.Contains(searchKey) || (p.ClientMobile != null && p.ClientMobile.Contains(searchKey))));

                response.Result = true;
                response.Data.PatientList = patients.OrderByDescending(p => p.Id).Select(p => new PatientRowVM
                {
                    Id = p.Id.ToString(),
                    ClientName = p.ClientName,
                    ClientMobile = p.ClientMobile ?? "",
                    Email = p.Email ?? "",
                    IdentityNumber = p.IdentityNumber ?? "",
                    NationalityId = p.NationalityId?.ToString() ?? "",
                    NationalityName = p.NationalityId.HasValue && nationalities.TryGetValue(p.NationalityId.Value, out var name) ? name : "",
                    Gender = p.Gender ?? "",
                    BirthDate = p.BirthDate?.ToString("yyyy-MM-dd") ?? "",
                }).ToList();
                return response;
            }
            catch (Exception ex)
            {
                response.Result = false;
                response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
                return response;
            }
        }

        public PostResponseModel UpdatePatientInfo(UpdatePatientInfoRequest request)
        {
            var response = new PostResponseModel();
            try
            {
                var patient = _unitOfWork.Patients.GetById(request.Id);
                if (patient == null || patient.IsDeleted)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Patient not found" });
                    return response;
                }
                if (string.IsNullOrWhiteSpace(request.ClientName))
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "ClientName is required" });
                    return response;
                }

                // Same mobile-dedup rule as creation: don't let an edit
                // collide with another patient's number.
                if (!string.IsNullOrWhiteSpace(request.ClientMobile))
                {
                    var trimmedMobile = request.ClientMobile.Trim();
                    var collision = _unitOfWork.Patients.Find(p => p.Id != request.Id && !p.IsDeleted && p.ClientMobile == trimmedMobile);
                    if (collision != null)
                    {
                        response.Result = false;
                        response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Another patient already uses this mobile number" });
                        return response;
                    }
                }

                patient.ClientName = request.ClientName.Trim();
                patient.ClientMobile = request.ClientMobile?.Trim();
                patient.Email = request.Email;
                patient.IdentityNumber = request.IdentityNumber;
                patient.NationalityId = request.NationalityId;
                patient.Gender = request.Gender;
                patient.BirthDate = request.BirthDate;
                _unitOfWork.Patients.Update(patient);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = patient.Id;
                return response;
            }
            catch (Exception ex)
            {
                response.Result = false;
                response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
                return response;
            }
        }

        /// <summary>Not a confirmed real endpoint — soft-deletes (IsDeleted=true);
        /// a patient with existing reservations can't be hard-deleted anyway
        /// (FK Restrict on MedicalReservation.PatientId).</summary>
        public PostResponseModel DeletePatient(long id)
        {
            var response = new PostResponseModel();
            try
            {
                var patient = _unitOfWork.Patients.GetById(id);
                if (patient == null)
                {
                    response.Result = false;
                    response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = "Patient not found" });
                    return response;
                }

                patient.IsDeleted = true;
                _unitOfWork.Patients.Update(patient);
                _unitOfWork.Complete();

                response.Result = true;
                response.ID = patient.Id;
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
