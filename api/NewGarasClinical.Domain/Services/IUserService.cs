using NewGarasClinical.Domain.Models;

namespace NewGarasClinical.Domain.Services
{
    public interface IUserService
    {
        LoginResponse Login(LoginRequest request);
    }
}
