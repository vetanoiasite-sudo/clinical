namespace NewGarasClinical.Infrastructure.Entities
{
    /// <summary>"Client" in the real app's terminology — AddClientPatientInfo /
    /// GetClientList. Kept minimal to what the reservation flow needs.</summary>
    public class Patient
    {
        public long Id { get; set; }
        public string ClientName { get; set; }
        public string ClientMobile { get; set; }
        public string Email { get; set; }
        public string IdentityNumber { get; set; }
        public int? NationalityId { get; set; }
        public string Gender { get; set; }
        public DateTime? BirthDate { get; set; }
        public int? SalesPersonId { get; set; }
        public bool IsDeleted { get; set; } = false;

        public virtual ICollection<MedicalReservation> Reservations { get; set; } = new List<MedicalReservation>();
    }
}
