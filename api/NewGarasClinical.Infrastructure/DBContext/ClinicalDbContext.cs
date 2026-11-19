using Microsoft.EntityFrameworkCore;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Helper;
using NewGarasClinical.Infrastructure.Helper.TenantService;

namespace NewGarasClinical.Infrastructure.DBContext
{
    public class ClinicalDbContext : DbContext
    {
        private readonly ITenantService _tenantService;

        public ClinicalDbContext(ITenantService tenantService)
        {
            _tenantService = tenantService;
        }

        public ClinicalDbContext(DbContextOptions<ClinicalDbContext> options, ITenantService tenantService)
            : base(options)
        {
            _tenantService = tenantService;
        }

        public virtual DbSet<Room> Rooms { get; set; }
        public virtual DbSet<Speciality> Specialities { get; set; }
        public virtual DbSet<WeekDay> WeekDays { get; set; }
        public virtual DbSet<PercentageType> PercentageTypes { get; set; }
        public virtual DbSet<DoctorScheduleStatus> DoctorScheduleStatuses { get; set; }
        public virtual DbSet<User> Users { get; set; }
        public virtual DbSet<UserSession> UserSessions { get; set; }
        public virtual DbSet<DoctorSchedule> DoctorSchedules { get; set; }
        public virtual DbSet<Patient> Patients { get; set; }
        public virtual DbSet<PaymentMethod> PaymentMethods { get; set; }
        public virtual DbSet<PatientType> PatientTypes { get; set; }
        public virtual DbSet<MedicalReservation> MedicalReservations { get; set; }
        public virtual DbSet<PosNumber> PosNumbers { get; set; }
        public virtual DbSet<DailyTreasury> DailyTreasuries { get; set; }
        public virtual DbSet<Branch> Branches { get; set; }
        public virtual DbSet<Nationality> Nationalities { get; set; }
        public virtual DbSet<Department> Departments { get; set; }
        public virtual DbSet<JobTitle> JobTitles { get; set; }
        public virtual DbSet<UserGroup> UserGroups { get; set; }
        public virtual DbSet<ClinicWorkingHours> ClinicWorkingHours { get; set; }
        public virtual DbSet<ClinicFeature> ClinicFeatures { get; set; }

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            if (!optionsBuilder.IsConfigured)
            {
                var connectionString = _tenantService.GetConnectionString();
                if (!string.IsNullOrEmpty(connectionString))
                {
                    optionsBuilder.UseSqlServer(connectionString);
                }
            }
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<DoctorSchedule>().Property(d => d.ExaminationPrice).HasPrecision(18, 2);
            modelBuilder.Entity<DoctorSchedule>().Property(d => d.ConsultationPrice).HasPrecision(18, 2);

            // WeekDayId doubles as the key here (a plain 1:1 with WeekDay) —
            // doesn't match EF's "Id"/"ClinicWorkingHoursId" naming
            // convention, so it needs an explicit HasKey. ValueGeneratedNever
            // matters just as much: without it EF treats an int PK as an
            // IDENTITY column, which would silently ignore the WeekDayId we
            // explicitly set (1–7) and assign its own instead, breaking the
            // 1:1 with WeekDay.
            modelBuilder.Entity<ClinicWorkingHours>().HasKey(h => h.WeekDayId);
            modelBuilder.Entity<ClinicWorkingHours>().Property(h => h.WeekDayId).ValueGeneratedNever();

            // FeatureKey is a plain string PK (e.g. "inventory", "surgery") —
            // needs an explicit HasKey since it doesn't match EF's "Id"
            // naming convention. No ValueGeneratedNever needed: EF only
            // defaults to an auto-increment IDENTITY column for an int PK.
            modelBuilder.Entity<ClinicFeature>().HasKey(f => f.FeatureKey);

            modelBuilder.Entity<DoctorSchedule>()
                .HasOne(d => d.Room)
                .WithMany(r => r.DoctorSchedules)
                .HasForeignKey(d => d.RoomId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DoctorSchedule>()
                .HasOne(d => d.Doctor)
                .WithMany(u => u.DoctorSchedules)
                .HasForeignKey(d => d.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DoctorSchedule>()
                .HasOne(d => d.Speciality)
                .WithMany()
                .HasForeignKey(d => d.SpecialityId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DoctorSchedule>()
                .HasOne(d => d.WeekDay)
                .WithMany()
                .HasForeignKey(d => d.WeekDayId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DoctorSchedule>()
                .HasOne(d => d.PercentageType)
                .WithMany()
                .HasForeignKey(d => d.PercentageTypeId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DoctorSchedule>()
                .HasOne(d => d.Status)
                .WithMany()
                .HasForeignKey(d => d.StatusId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<UserSession>()
                .HasOne(s => s.User)
                .WithMany(u => u.UserSessions)
                .HasForeignKey(s => s.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<MedicalReservation>()
                .HasOne(r => r.Patient)
                .WithMany(p => p.Reservations)
                .HasForeignKey(r => r.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<MedicalReservation>()
                .HasOne(r => r.DoctorSchedule)
                .WithMany()
                .HasForeignKey(r => r.DoctorScheduleId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DailyTreasury>()
                .HasOne(t => t.PosNumber)
                .WithMany()
                .HasForeignKey(t => t.PosNumberId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<DailyTreasury>().Property(t => t.OpeningBalance).HasPrecision(18, 2);
            modelBuilder.Entity<DailyTreasury>().Property(t => t.ClosingBalance).HasPrecision(18, 2);

            SeedLookups(modelBuilder);
        }

        /// <summary>Seed data for the DDL tables — the exact lists the real
        /// Flutter screens show (weekdays, percentage types, schedule status).</summary>
        private static void SeedLookups(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<WeekDay>().HasData(
                new WeekDay { Id = 1, Name = "Sunday", NameAr = "الأحد" },
                new WeekDay { Id = 2, Name = "Monday", NameAr = "الإتنين" },
                new WeekDay { Id = 3, Name = "Tuesday", NameAr = "الثلاثاء" },
                new WeekDay { Id = 4, Name = "Wednesday", NameAr = "الأربعاء" },
                new WeekDay { Id = 5, Name = "Thursday", NameAr = "الخميس" },
                new WeekDay { Id = 6, Name = "Friday", NameAr = "الجمعة" },
                new WeekDay { Id = 7, Name = "Saturday", NameAr = "السبت" }
            );

            modelBuilder.Entity<PercentageType>().HasData(
                new PercentageType { Id = 1, Name = "Percentage", NameAr = "نسبة" },
                new PercentageType { Id = 2, Name = "Fixed", NameAr = "مبلغ ثابت" }
            );

            modelBuilder.Entity<DoctorScheduleStatus>().HasData(
                new DoctorScheduleStatus { Id = 1, Name = "Active", NameAr = "نشط" },
                new DoctorScheduleStatus { Id = 2, Name = "Inactive", NameAr = "غير نشط" }
            );

            modelBuilder.Entity<PaymentMethod>().HasData(
                new PaymentMethod { Id = 1, Name = "Visa" },
                new PaymentMethod { Id = 2, Name = "Cash" }
            );

            modelBuilder.Entity<PatientType>().HasData(
                new PatientType { Id = 1, Name = "Park" },
                new PatientType { Id = 2, Name = "Normal" }
            );

            modelBuilder.Entity<Speciality>().HasData(
                new Speciality { Id = 1, Name = "Internal Medicine", NameAr = "باطنة", Active = true },
                new Speciality { Id = 2, Name = "Pediatrics", NameAr = "أطفال", Active = true },
                new Speciality { Id = 3, Name = "Dermatology", NameAr = "جلدية", Active = true }
            );

            modelBuilder.Entity<PosNumber>().HasData(
                new PosNumber { Id = 1, Number = "POS-1" }
            );

            modelBuilder.Entity<Branch>().HasData(
                new Branch { Id = 1, Name = "Main Branch", NameAr = "الفرع الرئيسي" }
            );

            modelBuilder.Entity<Nationality>().HasData(
                new Nationality { Id = 1, Nationality1 = "Egyptian" },
                new Nationality { Id = 2, Nationality1 = "Saudi" },
                new Nationality { Id = 3, Nationality1 = "Emirati" }
            );

            modelBuilder.Entity<Department>().HasData(
                new Department { Id = 1, Name = "Administration" }
            );

            modelBuilder.Entity<JobTitle>().HasData(
                new JobTitle { Id = 1, Name = "System Administrator" }
            );

            modelBuilder.Entity<UserGroup>().HasData(
                new UserGroup { Id = 1, Name = "Administrators" }
            );

            // Default working hours (08:00–20:00, all 7 days working) — the
            // schedule grids' previous hardcoded default, now editable PER
            // DAY from the Settings screen (a clinic might close Fridays,
            // or open later on weekends).
            modelBuilder.Entity<ClinicWorkingHours>().HasData(
                new ClinicWorkingHours { WeekDayId = 1, IsWorkingDay = true, OpeningTime = "08:00:00", ClosingTime = "20:00:00" },
                new ClinicWorkingHours { WeekDayId = 2, IsWorkingDay = true, OpeningTime = "08:00:00", ClosingTime = "20:00:00" },
                new ClinicWorkingHours { WeekDayId = 3, IsWorkingDay = true, OpeningTime = "08:00:00", ClosingTime = "20:00:00" },
                new ClinicWorkingHours { WeekDayId = 4, IsWorkingDay = true, OpeningTime = "08:00:00", ClosingTime = "20:00:00" },
                new ClinicWorkingHours { WeekDayId = 5, IsWorkingDay = true, OpeningTime = "08:00:00", ClosingTime = "20:00:00" },
                new ClinicWorkingHours { WeekDayId = 6, IsWorkingDay = true, OpeningTime = "08:00:00", ClosingTime = "20:00:00" },
                new ClinicWorkingHours { WeekDayId = 7, IsWorkingDay = true, OpeningTime = "08:00:00", ClosingTime = "20:00:00" }
            );

            // Which of the 18 /dashboard department cards this clinic
            // actually has — a clinic without a pharmacy or an operating
            // room shouldn't be asked to configure one. All off by default
            // except "outpatient": this app's own screens (doctor
            // schedule, clinic reservation, …) ARE the Outpatient Clinics
            // department, so it's the one department a clinic running this
            // software always has. The admin turns on whichever of the
            // other 17 this specific clinic also runs (/settings). Display
            // names for each key live in SettingsService.FeatureCatalog,
            // not here.
            modelBuilder.Entity<ClinicFeature>().HasData(
                new ClinicFeature { FeatureKey = "rays", IsEnabled = false },
                new ClinicFeature { FeatureKey = "analysisLab", IsEnabled = false },
                new ClinicFeature { FeatureKey = "pharmacy", IsEnabled = false },
                new ClinicFeature { FeatureKey = "outpatient", IsEnabled = true },
                new ClinicFeature { FeatureKey = "emergency", IsEnabled = false },
                new ClinicFeature { FeatureKey = "physio", IsEnabled = false },
                new ClinicFeature { FeatureKey = "accounts", IsEnabled = false },
                new ClinicFeature { FeatureKey = "patientAffairs", IsEnabled = false },
                new ClinicFeature { FeatureKey = "historyPatient", IsEnabled = false },
                new ClinicFeature { FeatureKey = "hotelRooms", IsEnabled = false },
                new ClinicFeature { FeatureKey = "posBazaar", IsEnabled = false },
                new ClinicFeature { FeatureKey = "operations", IsEnabled = false },
                new ClinicFeature { FeatureKey = "internal", IsEnabled = false },
                new ClinicFeature { FeatureKey = "purchasing", IsEnabled = false },
                new ClinicFeature { FeatureKey = "stores", IsEnabled = false },
                new ClinicFeature { FeatureKey = "hr", IsEnabled = false },
                new ClinicFeature { FeatureKey = "contracts", IsEnabled = false },
                new ClinicFeature { FeatureKey = "dataAnalysis", IsEnabled = false }
            );

            // One login-able demo user so /User/login has something to authenticate
            // against without a separate seeding step.
            modelBuilder.Entity<User>().HasData(new User
            {
                Id = 1,
                FirstName = "Admin",
                ArFirstName = "أدمن",
                LastName = "Demo",
                ArLastName = "ديمو",
                Email = "admin@clinicaldemo.local",
                Active = true,
                IsDeleted = false,
                Password = Encrypt_Decrypt.Encrypt("P@ssw0rd", AppConstants.EncryptionKey),
                RoleName = "clinic_admin",
                BranchId = 1,
                DepartmentId = 1,
                JobTitleId = 1,
                GroupId = 1,
            });
        }
    }
}
