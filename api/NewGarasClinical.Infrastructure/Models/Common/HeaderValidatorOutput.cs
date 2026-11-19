namespace NewGarasClinical.Infrastructure.Models.Common
{
    public class HeaderValidatorOutput
    {
        public bool Result;
        public List<Error> Errors = new List<Error>();
        public long UserId;
        public string CompanyName;
        public string RoleName;
    }
}
