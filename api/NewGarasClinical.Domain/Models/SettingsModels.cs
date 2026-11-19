namespace NewGarasClinical.Domain.Models
{
    public class WorkingHoursRowVM
    {
        public int WeekDayId { get; set; }
        public string WeekDayName { get; set; }
        public string WeekDayNameAr { get; set; }
        public bool IsWorkingDay { get; set; }
        /// <summary>Meaningless (left as whatever was last saved) when
        /// IsWorkingDay is false.</summary>
        public string OpeningTime { get; set; }
        public string ClosingTime { get; set; }
    }

    public class WorkingDayInput
    {
        public int WeekDayId { get; set; }
        public bool IsWorkingDay { get; set; }
        public string OpeningTime { get; set; }
        public string ClosingTime { get; set; }
    }

    /// <summary>POST /Settings/UpdateWorkingHours body — all 7 days saved
    /// together in one call, since the form always shows and edits the
    /// whole week at once.</summary>
    public class UpdateWorkingHoursRequest
    {
        public List<WorkingDayInput> Days { get; set; } = new List<WorkingDayInput>();
    }

    public class ClinicFeatureVM
    {
        public string FeatureKey { get; set; }
        public string Name { get; set; }
        public string NameAr { get; set; }
        public bool IsEnabled { get; set; }
    }

    public class FeatureInput
    {
        public string FeatureKey { get; set; }
        public bool IsEnabled { get; set; }
    }

    /// <summary>POST /Settings/UpdateFeatures body — all toggles saved
    /// together in one call, since the form always shows and edits the
    /// whole list at once.</summary>
    public class UpdateFeaturesRequest
    {
        public List<FeatureInput> Features { get; set; } = new List<FeatureInput>();
    }
}
