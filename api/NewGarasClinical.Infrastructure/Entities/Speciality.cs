namespace NewGarasClinical.Infrastructure.Entities
{
    public class Speciality
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string NameAr { get; set; }
        public bool Active { get; set; } = true;
        public string Description { get; set; }
    }
}
