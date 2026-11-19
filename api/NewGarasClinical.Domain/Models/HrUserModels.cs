namespace NewGarasClinical.Domain.Models
{
    /// <summary>`hr_user_list_model.dart` shape: Data.HrUserLists, id key "Id"
    /// (capital-I lowercase-d — NOT the "ID" all-caps most DDLs use).</summary>
    public class HrUserListData
    {
        public List<HrUserListItemVM> HrUserLists { get; set; } = new List<HrUserListItemVM>();
    }

    public class HrUserListItemVM
    {
        public string Id { get; set; }
        public string Name { get; set; }
        public string ImgPath { get; set; }
        /// <summary>Additive — the doctor's own Arabic name, kept separate
        /// (not folded into Name) so the frontend can show whichever one
        /// matches the current UI language instead of both at once.</summary>
        public string NameAr { get; set; }
        /// <summary>Additive — the doctor's own default specialty (User.SpecialityId),
        /// so the schedule-add form can prefill it instead of starting blank.</summary>
        public string SpecialityId { get; set; }
        public string SpecialityName { get; set; }
        /// <summary>Additive — the doctor's own default percentage type.</summary>
        public string PercentageTypeId { get; set; }
        public string PercentageTypeName { get; set; }
    }
}
