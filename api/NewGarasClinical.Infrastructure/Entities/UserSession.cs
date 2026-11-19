namespace NewGarasClinical.Infrastructure.Entities
{
    public class UserSession
    {
        public long Id { get; set; }
        public long UserId { get; set; }
        public bool Active { get; set; } = true;
        public DateTime CreationDate { get; set; } = DateTime.Now;
        public DateTime EndDate { get; set; }
        public string ModifiedBy { get; set; }

        public virtual User User { get; set; }
    }
}
