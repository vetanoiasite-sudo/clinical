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

app.UseCors();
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
