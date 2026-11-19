using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;

namespace NewGarasClinical.Infrastructure.Helper.TenantService
{
    /// <summary>Copy of Garas-Transportation-API's TenantService: resolves the
    /// request's "CompanyName" header to a Tenant (and its connection string)
    /// from the "TenantSettings" section of appsettings.json.</summary>
    public class TenantService : ITenantService
    {
        private readonly TenantSettings _tenantSettings;
        private readonly IConfiguration _configuration;
        private Tenant _currentTenant;

        public TenantService(
            IOptions<TenantSettings> tenantSettings,
            IHttpContextAccessor contextAccessor,
            IConfiguration configuration)
        {
            _tenantSettings = tenantSettings.Value;
            _configuration = configuration;
            var httpContext = contextAccessor.HttpContext;

            if (httpContext != null)
            {
                if (httpContext.Request.Headers.TryGetValue("CompanyName", out var tenantId) && !string.IsNullOrEmpty(tenantId))
                {
                    SetTenant(tenantId!);
                }
                else
                {
                    SetTenant(_tenantSettings.Defaults?.ConnectionString != null ? _tenantSettings.Tenants.FirstOrDefault()?.TID : "clinicaldemo");
                }
            }
        }

        public bool SetTenant(string tenantId)
        {
            _currentTenant = _tenantSettings.Tenants?.FirstOrDefault(a => a.TID.ToLower() == tenantId.ToLower());

            if (_currentTenant == null)
                return false;

            if (string.IsNullOrEmpty(_currentTenant.ConnectionString))
            {
                var connectionStringFromConfig = _configuration.GetConnectionString(_currentTenant.TID);
                _currentTenant.ConnectionString = !string.IsNullOrEmpty(connectionStringFromConfig)
                    ? connectionStringFromConfig
                    : _tenantSettings.Defaults.ConnectionString;
            }

            return true;
        }

        public string GetConnectionString()
        {
            return _currentTenant?.ConnectionString ?? _tenantSettings.Defaults?.ConnectionString;
        }

        public string GetDatabaseProvider()
        {
            return _tenantSettings.Defaults?.DBProvider;
        }

        public Tenant GetTenant()
        {
            return _currentTenant;
        }
    }
}
