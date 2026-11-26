using Microsoft.OpenApi.Models;
using NewGarasClinical.Domain.Services;
using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Helper.TenantService;
using NewGarasClinical.Infrastructure.UnitOfWorkClass;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
    });
});

builder.Services.AddHttpContextAccessor();
builder.Services.AddTransient<ITenantService, TenantService>();
builder.Services.Configure<TenantSettings>(builder.Configuration.GetSection(nameof(TenantSettings)));

builder.Services.AddControllers().AddJsonOptions(options =>
{
    // Same convention as Garas-Transportation-API: JSON keys keep the exact
    // C# property casing (PascalCase / the odd lower-case field) instead of
    // being forced to camelCase.
    options.JsonSerializerOptions.PropertyNamingPolicy = null;
});

builder.Services.AddDbContext<ClinicalDbContext>();
builder.Services.AddTransient<IUnitOfWork, UnitOfWork>();

builder.Services.AddScoped<IDoctorScheduleService, DoctorScheduleService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IReservationService, ReservationService>();
builder.Services.AddScoped<IPatientService, PatientService>();
builder.Services.AddScoped<IHrUserService, HrUserService>();
builder.Services.AddScoped<ITreasuryService, TreasuryService>();
builder.Services.AddScoped<IAnalyticsService, AnalyticsService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<ISettingsService, SettingsService>();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Garas Clinical API (demo)", Version = "v1" });

    // Lets Swagger UI's "Authorize" dialog store CompanyName/UserToken once and
    // send them on every "Try it out" — same two headers every endpoint needs.
    c.AddSecurityDefinition("CompanyName", new OpenApiSecurityScheme
    {
        Name = "CompanyName",
        Type = SecuritySchemeType.ApiKey,
        In = ParameterLocation.Header,
        Description = "Tenant key — use \"clinicaldemo\".",
    });
    c.AddSecurityDefinition("UserToken", new OpenApiSecurityScheme
    {
        Name = "UserToken",
        Type = SecuritySchemeType.ApiKey,
        In = ParameterLocation.Header,
        Description = "From POST /User/login's response Data.UserToken.",
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "CompanyName" } }, Array.Empty<string>() },
        { new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "UserToken" } }, Array.Empty<string>() },
    });
});

// Report exports (XLS/PDF) are written under wwwroot/exports and served as
// static files — the directory must exist before UseStaticFiles() runs.
var webRoot = builder.Environment.WebRootPath ?? Path.Combine(builder.Environment.ContentRootPath, "wwwroot");
Directory.CreateDirectory(Path.Combine(webRoot, "exports"));

var app = builder.Build();

// Schema top-up: the database is restored from a .bak and migrations are not
// run automatically, so make sure MedicalReservations.CreationDate exists in
// every tenant database (same SQL as migration AddReservationCreationDate).
{
    var connectionStrings = app.Configuration.GetSection("TenantSettings:Tenants").GetChildren()
        .Select(t => t["ConnectionString"])
        .Append(app.Configuration["TenantSettings:Defaults:ConnectionString"])
        .Where(cs => !string.IsNullOrWhiteSpace(cs))
        .Distinct();
    foreach (var cs in connectionStrings)
    {
        try
        {
            using var conn = new Microsoft.Data.SqlClient.SqlConnection(cs);
            conn.Open();
            using var cmd = conn.CreateCommand();
            cmd.CommandText =
                "IF COL_LENGTH('MedicalReservations', 'CreationDate') IS NULL " +
                "ALTER TABLE [MedicalReservations] ADD [CreationDate] datetime2 NULL;";
            cmd.ExecuteNonQuery();
        }
        catch (Exception ex)
        {
            app.Logger.LogError(ex, "Could not add MedicalReservations.CreationDate");
        }
    }
}

app.UseCors();

// Free-text header filters (search boxes) arrive percent-encoded from the web
// client when they contain non-ASCII characters such as Arabic — decode them
// back before model binding reads them.
var encodedTextHeaders = new[] { "SearchKey", "ClientName" };
app.Use(async (ctx, next) =>
{
    foreach (var name in encodedTextHeaders)
    {
        if (ctx.Request.Headers.TryGetValue(name, out var raw) && raw.ToString().Contains('%'))
        {
            try { ctx.Request.Headers[name] = Uri.UnescapeDataString(raw.ToString()); }
            catch { /* leave the value as sent */ }
        }
    }
    await next();
});
app.UseStaticFiles();
app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.DocumentTitle = "Garas Clinical API (demo)";
    options.EnablePersistAuthorization();
});

app.UseAuthorization();
app.MapControllers();

app.Run();
