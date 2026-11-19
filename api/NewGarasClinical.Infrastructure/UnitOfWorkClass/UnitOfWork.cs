using NewGarasClinical.Infrastructure.DBContext;
using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Repositories;

namespace NewGarasClinical.Infrastructure.UnitOfWorkClass
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly ClinicalDbContext _context;

        public UnitOfWork(ClinicalDbContext context)
        {
            _context = context;
            Rooms = new BaseRepository<Room, int>(_context);
            Specialities = new BaseRepository<Speciality, int>(_context);
            WeekDays = new BaseRepository<WeekDay, int>(_context);
            PercentageTypes = new BaseRepository<PercentageType, int>(_context);
            DoctorScheduleStatuses = new BaseRepository<DoctorScheduleStatus, int>(_context);
            Users = new BaseRepository<User, long>(_context);
            UserSessions = new BaseRepository<UserSession, long>(_context);
            DoctorSchedules = new BaseRepository<DoctorSchedule, long>(_context);
            Patients = new BaseRepository<Patient, long>(_context);
            PaymentMethods = new BaseRepository<PaymentMethod, int>(_context);
            PatientTypes = new BaseRepository<PatientType, int>(_context);
            MedicalReservations = new BaseRepository<MedicalReservation, long>(_context);
            PosNumbers = new BaseRepository<PosNumber, int>(_context);
            DailyTreasuries = new BaseRepository<DailyTreasury, long>(_context);
            Branches = new BaseRepository<Branch, int>(_context);
            Nationalities = new BaseRepository<Nationality, int>(_context);
            Departments = new BaseRepository<Department, int>(_context);
            JobTitles = new BaseRepository<JobTitle, int>(_context);
            UserGroups = new BaseRepository<UserGroup, int>(_context);
            ClinicWorkingHours = new BaseRepository<ClinicWorkingHours, int>(_context);
            ClinicFeatures = new BaseRepository<ClinicFeature, string>(_context);
        }

        public IBaseRepository<Room, int> Rooms { get; }
        public IBaseRepository<Speciality, int> Specialities { get; }
        public IBaseRepository<WeekDay, int> WeekDays { get; }
        public IBaseRepository<PercentageType, int> PercentageTypes { get; }
        public IBaseRepository<DoctorScheduleStatus, int> DoctorScheduleStatuses { get; }
        public IBaseRepository<User, long> Users { get; }
        public IBaseRepository<UserSession, long> UserSessions { get; }
        public IBaseRepository<DoctorSchedule, long> DoctorSchedules { get; }
        public IBaseRepository<Patient, long> Patients { get; }
        public IBaseRepository<PaymentMethod, int> PaymentMethods { get; }
        public IBaseRepository<PatientType, int> PatientTypes { get; }
        public IBaseRepository<MedicalReservation, long> MedicalReservations { get; }
        public IBaseRepository<PosNumber, int> PosNumbers { get; }
        public IBaseRepository<DailyTreasury, long> DailyTreasuries { get; }
        public IBaseRepository<Branch, int> Branches { get; }
        public IBaseRepository<Nationality, int> Nationalities { get; }
        public IBaseRepository<Department, int> Departments { get; }
        public IBaseRepository<JobTitle, int> JobTitles { get; }
        public IBaseRepository<UserGroup, int> UserGroups { get; }
        public IBaseRepository<ClinicWorkingHours, int> ClinicWorkingHours { get; }
        public IBaseRepository<ClinicFeature, string> ClinicFeatures { get; }

        public int Complete() => _context.SaveChanges();

        public void Dispose() => _context.Dispose();
    }
}
