namespace NewGarasClinical.Infrastructure.Entities
{
    /// <summary>One open/close cycle for a POS/cashier number. TotalReceipts,
    /// ReservationAmount and Difference are NOT stored — the real backend
    /// computes them (per the web frontend's treasury.ts header comment), so
    /// this slice derives them the same way at read time.</summary>
    public class DailyTreasury
    {
        public long Id { get; set; }
        public int PosNumberId { get; set; }
        public bool IsOpeningBalance { get; set; }
        public decimal? OpeningBalance { get; set; }
        public decimal? ClosingBalance { get; set; }
        public long CreatedById { get; set; }
        public DateTime CreationDate { get; set; } = DateTime.Now;
        public DateTime? ClosingDate { get; set; }

        public virtual PosNumber PosNumber { get; set; }
    }
}
