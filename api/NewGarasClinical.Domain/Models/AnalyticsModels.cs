namespace NewGarasClinical.Domain.Models
{
    public class DashboardCountSum
    {
        public int Count { get; set; }
        public decimal Sum { get; set; }
    }

    /// <summary>`GetMedicalDashboard` response — Data.Day/Month/Year/Duration.</summary>
    public class DashboardHeaderData
    {
        public DashboardCountSum Day { get; set; }
        public DashboardCountSum Month { get; set; }
        public DashboardCountSum Year { get; set; }
        public DashboardCountSum Duration { get; set; }
    }

    public class TopDoctorVM
    {
        public string Name { get; set; }
        public int Count { get; set; }
        public decimal Sum { get; set; }
        public string Img { get; set; }
    }

    public class DoctorOfDepartmentVM
    {
        public string DoctorName { get; set; }
        public string DoctorId { get; set; }
        public string DoctorImg { get; set; }
        public decimal TotalSum { get; set; }
        public int TicketsCount { get; set; }
        public int PatientsCount { get; set; }
    }

    public class DepartmentBreakdownVM
    {
        public string Name { get; set; }
        public string NameAr { get; set; }
        public int Count { get; set; }
        public decimal Sum { get; set; }
        public string GroupedById { get; set; }
        public List<DoctorOfDepartmentVM> DoctorsOfDepartmentList { get; set; } = new();
    }

    public class DepartmentBreakdownData
    {
        public List<DepartmentBreakdownVM> InternalTicketDepartmentList { get; set; } = new();
    }

    /// <summary>One row of `GetDoctorEarnings` — this month's and this
    /// year's ticket count/revenue for a single doctor, side by side.</summary>
    public class DoctorEarningsVM
    {
        public string DoctorId { get; set; }
        public string DoctorName { get; set; }
        public string DoctorNameAr { get; set; }
        public string SpecialityName { get; set; }
        public string SpecialityNameAr { get; set; }
        public int MonthCount { get; set; }
        public decimal MonthSum { get; set; }
        public int YearCount { get; set; }
        public decimal YearSum { get; set; }
        /// <summary>Only populated when the request carries a custom
        /// from/to range — 0 otherwise, which the frontend takes as "no
        /// range was asked for" and hides the column.</summary>
        public int RangeCount { get; set; }
        public decimal RangeSum { get; set; }
    }
}
