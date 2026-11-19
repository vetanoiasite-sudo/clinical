namespace NewGarasClinical.Infrastructure.Entities
{
    public class Room
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public bool Active { get; set; } = true;
        /// <summary>Optional — some rooms are equipped for a specific
        /// specialty, but most aren't dedicated to one, so this stays
        /// nullable rather than required.</summary>
        public int? SpecialityId { get; set; }

        public virtual ICollection<DoctorSchedule> DoctorSchedules { get; set; } = new List<DoctorSchedule>();
    }
}
