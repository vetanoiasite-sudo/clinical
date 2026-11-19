using System.Text;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Helper;
using NewGarasClinical.Infrastructure.Models.Common;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;
using OfficeOpenXml;

namespace NewGarasClinical.Domain.Services
{
    /// <summary>GetSalesOfferListForMedical reuses a generic cross-module
    /// "SalesOffer" concept on the real backend (see reports.ts's header
    /// comment) that has no equivalent table here — this slice derives the
    /// same rows straight from MedicalReservation. `creatorId`/`branchId`
    /// filters are accepted but are no-ops: this schema doesn't track a
    /// reservation's creator or branch.</summary>
    public class ReportService : IReportService
    {
        private readonly IUnitOfWork _unitOfWork;

        static ReportService()
        {
            ExcelPackage.LicenseContext = OfficeOpenXml.LicenseContext.NonCommercial;
        }

        public ReportService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        private decimal AmountOf(MedicalReservation r, Dictionary<long, DoctorSchedule> schedulesById)
        {
            if (!schedulesById.TryGetValue(r.DoctorScheduleId, out var schedule)) return 0;
            return r.Type switch
            {
                "Examination" => schedule.ExaminationPrice,
                "Consultation" => schedule.ConsultationPrice,
                _ => 0,
            };
        }

        private List<(MedicalReservation r, string patientName, string doctorName, decimal amount)> RowsInRange(DateTime? from, DateTime? to, string clientName)
        {
            var schedulesById = _unitOfWork.DoctorSchedules.GetAll().ToDictionary(s => s.Id, s => s);
            var doctors = _unitOfWork.Users.GetAll().ToDictionary(u => u.Id, u => $"{u.FirstName} {u.LastName}".Trim());
            var patients = _unitOfWork.Patients.GetAll().ToDictionary(p => p.Id, p => p.ClientName);

            return _unitOfWork.MedicalReservations.FindAll(r =>
                    (!from.HasValue || r.ReservationDate.Date >= from.Value.Date) &&
                    (!to.HasValue || r.ReservationDate.Date <= to.Value.Date))
                .Select(r => (
                    r,
                    patientName: patients.TryGetValue(r.PatientId, out var pn) ? pn : "",
                    doctorName: doctors.TryGetValue(r.DoctorId, out var dn) ? dn : "",
                    amount: AmountOf(r, schedulesById)))
                .Where(x => string.IsNullOrEmpty(clientName) || x.patientName.Contains(clientName))
                .OrderByDescending(x => x.r.ReservationDate)
                .ToList();
        }

        public SalesOfferListResponse GetSalesOfferListForMedical(long? creatorId, int? branchId, string clientName, DateTime? from, DateTime? to, int? currentPage, int? numberOfItemsPerPage)
        {
            var response = new SalesOfferListResponse();
            try
            {
                var rows = RowsInRange(from, to, clientName);

                var page = currentPage.GetValueOrDefault() > 0 ? currentPage.Value : 1;
                var pageSize = numberOfItemsPerPage.GetValueOrDefault() > 0 ? numberOfItemsPerPage.Value : rows.Count;
                var pageRows = rows.Skip((page - 1) * pageSize).Take(pageSize).ToList();

                response.Result = true;
                response.SalesOfferList.SalesOfferList = pageRows.Select(x => new OrderRowVM
                {
                    Id = x.r.Id.ToString(),
                    OfferSerial = x.r.Serial.ToString(),
                    CreatedBy = "",
                    CreatorName = "",
                    ClientName = x.patientName,
                    DoctorName = x.doctorName,
                    OfferAmount = x.amount,
                    Status = x.r.Active ? "Completed" : "Cancelled",
                    CreationDate = x.r.ReservationDate.ToString("yyyy-MM-dd"),
                }).ToList();
                response.PaginationHeader = new PaginationHeader
                {
                    CurrentPage = page,
                    ItemsPerPage = pageSize,
                    TotalItems = rows.Count,
                    TotalPages = pageSize > 0 ? (int)Math.Ceiling(rows.Count / (double)pageSize) : 0,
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

        public BaseResponseWithData<string> ExportExcel(DateTime? from, DateTime? to, long? userId, string webRootPath, string baseUrl)
        {
            var response = new BaseResponseWithData<string>();
            try
            {
                var rows = RowsInRange(from, to, null);

                using var package = new ExcelPackage();
                var sheet = package.Workbook.Worksheets.Add("Orders");
                string[] headers = { "Serial", "Patient", "Doctor", "Amount", "Status", "Date" };
                for (var i = 0; i < headers.Length; i++) sheet.Cells[1, i + 1].Value = headers[i];
                for (var i = 0; i < rows.Count; i++)
                {
                    var (r, patientName, doctorName, amount) = rows[i];
                    sheet.Cells[i + 2, 1].Value = r.Serial;
                    sheet.Cells[i + 2, 2].Value = patientName;
                    sheet.Cells[i + 2, 3].Value = doctorName;
                    sheet.Cells[i + 2, 4].Value = amount;
                    sheet.Cells[i + 2, 5].Value = r.Active ? "Completed" : "Cancelled";
                    sheet.Cells[i + 2, 6].Value = r.ReservationDate.ToString("yyyy-MM-dd");
                }

                var exportsDir = Path.Combine(webRootPath, "exports");
                Directory.CreateDirectory(exportsDir);
                var fileName = $"orders-{Guid.NewGuid():N}.xlsx";
                package.SaveAs(new FileInfo(Path.Combine(exportsDir, fileName)));

                response.Result = true;
                response.Data = $"{baseUrl}/exports/{fileName}";
                return response;
            }
            catch (Exception ex)
            {
                response.Result = false;
                response.Errors.Add(new Error { ErrorCode = "Err10", ErrorMSG = ex.InnerException?.Message ?? ex.Message });
                return response;
            }
        }

        public BaseResponseWithData<string> ExportPdf(DateTime? fromDate, DateTime? toDate, long? userId, string webRootPath, string baseUrl)
        {
            var response = new BaseResponseWithData<string>();
            try
            {
                var rows = RowsInRange(fromDate, toDate, null);

                var lines = new List<string> { "Clinical Reservation Orders", $"{fromDate:yyyy-MM-dd} - {toDate:yyyy-MM-dd}", "" };
                lines.AddRange(rows.Select(x => $"#{x.r.Serial}  {x.patientName}  {x.doctorName}  {x.amount:0.##}  {(x.r.Active ? "Completed" : "Cancelled")}  {x.r.ReservationDate:yyyy-MM-dd}"));
                var pdfBytes = MinimalPdfWriter.WriteTextPage(lines);

                var exportsDir = Path.Combine(webRootPath, "exports");
                Directory.CreateDirectory(exportsDir);
                var fileName = $"orders-{Guid.NewGuid():N}.pdf";
                File.WriteAllBytes(Path.Combine(exportsDir, fileName), pdfBytes);

                response.Result = true;
                response.Data = $"{baseUrl}/exports/{fileName}";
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
