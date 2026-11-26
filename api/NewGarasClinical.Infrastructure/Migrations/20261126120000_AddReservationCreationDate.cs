using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using NewGarasClinical.Infrastructure.DBContext;

#nullable disable

namespace NewGarasClinical.Infrastructure.Migrations
{
    /// <summary>Adds MedicalReservations.CreationDate (when the booking was
    /// made) so the daily treasury counts each fee in the drawer that was open
    /// at that moment. Idempotent: the API also adds this column on startup
    /// (see Program.cs), so this must not fail if it already exists.</summary>
    [DbContext(typeof(ClinicalDbContext))]
    [Migration("20261126120000_AddReservationCreationDate")]
    public partial class AddReservationCreationDate : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "IF COL_LENGTH('MedicalReservations', 'CreationDate') IS NULL " +
                "ALTER TABLE [MedicalReservations] ADD [CreationDate] datetime2 NULL;");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "CreationDate", table: "MedicalReservations");
        }
    }
}
