namespace NewGarasClinical.Infrastructure.Helper
{
    /// <summary>Same allow-list pattern as Garas-Transportation-API's
    /// ValidateCompanyName — just scoped to this demo backend's one tenant.</summary>
    public class ValidateCompanyName
    {
        public List<string> ValidCompanyNames = new List<string> { "clinicaldemo" };

        public bool ValidateInput(string userInput)
        {
            return !string.IsNullOrEmpty(userInput) && ValidCompanyNames.Contains(userInput.Trim().ToLower());
        }
    }
}
