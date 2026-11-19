namespace NewGarasClinical.Domain.Models
{
    /// <summary>`last_medical_daily_treasury_balance_model.dart` shape — TotalReceipts/
    /// ReservationAmount/Difference are computed at read time, not stored.</summary>
    public class TreasuryRowVM
    {
        public string Id { get; set; }
        public string PosNumberId { get; set; }
        public string PosNumberName { get; set; }
        public bool IsOpeningBalance { get; set; }
        public decimal? OpeningBalance { get; set; }
        public decimal? ClosingBalance { get; set; }
        public decimal TotalReceipts { get; set; }
        public decimal ReservationAmount { get; set; }
        public decimal? Difference { get; set; }
        public string CreatedByName { get; set; }
        public string CreationDate { get; set; }
        public string ClosingDate { get; set; }
    }

    public class AddMedicalOpenBalanceRequest
    {
        public int PosNumberId { get; set; }
        public decimal OpeningBalance { get; set; }
        public string type { get; set; }
    }

    public class AddMedicalClosingBalanceRequest
    {
        public long ID { get; set; }
        public decimal ClosingBalance { get; set; }
    }

    public class AddPosNumberRequest
    {
        public string POSNumber { get; set; }
    }

    /// <summary>`PosNumberDdlModel` — its own shape: plain `Data` array (not
    /// `DDLList`), items still `ID` all-caps.</summary>
    public class PosNumberDdlItem
    {
        public string ID { get; set; }
        public string Name { get; set; }
    }
}
