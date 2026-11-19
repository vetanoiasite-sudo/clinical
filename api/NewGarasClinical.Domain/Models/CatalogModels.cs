using NewGarasClinical.Infrastructure.Models.Common;

namespace NewGarasClinical.Domain.Models
{
    /// <summary>`nationality_model.dart` shape: plain `Data` array (not
    /// `DDLList`), `Id` lowercase-d, name field is "Nationality1".</summary>
    public class NationalityItemVM
    {
        public int Id { get; set; }
        public string Nationality1 { get; set; }
    }

    public class NationalityListResponse : BaseResponse
    {
        public List<NationalityItemVM> Data { get; set; } = new();
    }
}
