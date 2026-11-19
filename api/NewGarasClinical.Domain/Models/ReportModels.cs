using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Models
{
    public class OrderRowVM
    {
        /// <summary>Lowercase "d" — confirmed from the generic SalesOffer model
        /// the real backend reuses here (reports.ts's header comment).</summary>
        public string Id { get; set; }
        public string OfferSerial { get; set; }
        public string CreatedBy { get; set; }
        public string CreatorName { get; set; }
        public string ClientName { get; set; }
        public string DoctorName { get; set; }
        public decimal OfferAmount { get; set; }
        public string Status { get; set; }
        public string CreationDate { get; set; }
    }

    /// <summary>The list sits at `SalesOfferList.SalesOfferList` — a
    /// `SalesOfferList` object at the response ROOT (sibling of Result/Errors)
    /// whose own `SalesOfferList` key holds the array. Confirmed real, not a
    /// typo — see reports.ts's header comment.</summary>
    public class SalesOfferListWrapper
    {
        public List<OrderRowVM> SalesOfferList { get; set; } = new();
    }

    public class SalesOfferListResponse : BaseResponse
    {
        public SalesOfferListWrapper SalesOfferList { get; set; } = new();
        public PaginationHeader PaginationHeader { get; set; }
    }
}
