namespace NewGarasClinical.Infrastructure.Helper.TenantService
{
    public interface ITenantService
    {
        bool SetTenant(string tenantId);
        string GetConnectionString();
        string GetDatabaseProvider();
        Tenant GetTenant();
    }
}
