using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Helper.TenantService;

namespace NewGarasClinicalAPI
{
    /// <summary>Lets `dotnet ef migrations add` / `database update` construct a
    /// ClinicalDbContext outside of a request — there is no HttpContext at
    /// design time, so the normal ITenantService(header) path can't run.</summary>
    public class ClinicalDbContextFactory : IDesignTimeDbContextFactory<ClinicalDbContext>
    {
        public ClinicalDbContext CreateDbContext(string[] args)
        {
            var optionsBuilder = new DbContextOptionsBuilder<ClinicalDbContext>();
            optionsBuilder.UseSqlServer("Server=(localdb)\\MSSQLLocalDB;Database=GarasClinicalDemo;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True;");
            return new ClinicalDbContext(optionsBuilder.Options, new DesignTimeTenantService());
        }

        private class DesignTimeTenantService : ITenantService
        {
            public bool SetTenant(string tenantId) => true;
            public string GetConnectionString() => null;
            public string GetDatabaseProvider() => "mssql";
            public Tenant GetTenant() => new Tenant { TID = "clinicaldemo", Name = "Clinical Demo" };
        }
    }
}
