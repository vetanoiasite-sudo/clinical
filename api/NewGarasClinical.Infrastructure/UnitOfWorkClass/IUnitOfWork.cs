using NewGarasClinical.Infrastructure.Entities;
using NewGarasClinical.Infrastructure.Repositories;

namespace NewGarasClinical.Infrastructure.UnitOfWorkClass
{
    public interface IUnitOfWork : IDisposable
    {
        IBaseRepository<Room, int> Rooms { get; }
        IBaseRepository<Speciality, int> Specialities { get; }
        IBaseRepository<WeekDay, int> WeekDays { get; }
        IBaseRepository<PercentageType, int> PercentageTypes { get; }
        IBaseRepository<DoctorScheduleStatus, int> DoctorScheduleStatuses { get; }
        IBaseRepository<User, long> Users { get; }
        IBaseRepository<UserSession, long> UserSessions { get; }
        IBaseRepository<DoctorSchedule, long> DoctorSchedules { get; }
        IBaseRepository<Patient, long> Patients { get; }
        IBaseRepository<PaymentMethod, int> PaymentMethods { get; }
        IBaseRepository<PatientType, int> PatientTypes { get; }
        IBaseRepository<MedicalReservation, long> MedicalReservations { get; }
        IBaseRepository<PosNumber, int> PosNumbers { get; }
        IBaseRepository<DailyTreasury, long> DailyTreasuries { get; }
        IBaseRepository<Branch, int> Branches { get; }
        IBaseRepository<Nationality, int> Nationalities { get; }
        IBaseRepository<Department, int> Departments { get; }
        IBaseRepository<JobTitle, int> JobTitles { get; }
        IBaseRepository<UserGroup, int> UserGroups { get; }
        IBaseRepository<ClinicWorkingHours, int> ClinicWorkingHours { get; }
        IBaseRepository<ClinicFeature, string> ClinicFeatures { get; }

        int Complete();
    }
}
