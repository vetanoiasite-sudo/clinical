using Microsoft.AspNetCore.Mvc;
using NewGarasClinical.Domain.Models;
using NewGarasClinical.Domain.Services;

namespace NewGarasClinicalAPI.Controllers
{
    [Route("User")]
    [ApiController]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;

        public UserController(IUserService userService)
        {
            _userService = userService;
        }

        /// <summary>POST /User/login — CompanyName still travels as a header like
        /// every other call (checked implicitly: an unknown CompanyName never
        /// reaches a valid tenant/session, so login just fails the same way).</summary>
        [HttpPost("login")]
        public IActionResult Login(LoginRequest request)
        {
            var response = _userService.Login(request);
            return Ok(response);
        }
    }
}
