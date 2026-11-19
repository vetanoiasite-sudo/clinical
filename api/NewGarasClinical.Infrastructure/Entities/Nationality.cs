namespace NewGarasClinical.Infrastructure.Entities
{
    /// <summary>Name field is "Nationality1" on purpose — matches the real
    /// model's own odd naming (nationality_model.dart), kept for parity.</summary>
    public class Nationality
    {
        public int Id { get; set; }
        public string Nationality1 { get; set; }
    }
}
