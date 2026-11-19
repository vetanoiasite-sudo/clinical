namespace NewGarasClinical.Infrastructure.Entities
{
    /// <summary>One row per weekday (WeekDayId is the primary key — a plain
    /// 1:1 with WeekDay, no separate Id needed). Replaces the earlier
    /// single clinic-wide ClinicSettings row: hours can now differ per day
    /// (e.g. Friday opening later), and a day can be marked not a working
    /// day at all (a standing weekly holiday).</summary>
    public class ClinicWorkingHours
    {
        public int WeekDayId { get; set; }
        public bool IsWorkingDay { get; set; } = true;
        /// <summary>"HH:mm:ss" — meaningless (ignored) when IsWorkingDay is
        /// false, same as every other time field in this project.</summary>
        public string OpeningTime { get; set; }
        public string ClosingTime { get; set; }
    }
}
