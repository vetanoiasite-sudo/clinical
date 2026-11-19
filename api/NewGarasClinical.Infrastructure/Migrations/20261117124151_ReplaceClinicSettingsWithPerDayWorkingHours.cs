using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace NewGarasClinical.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ReplaceClinicSettingsWithPerDayWorkingHours : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClinicSettings");

            migrationBuilder.CreateTable(
                name: "ClinicWorkingHours",
                columns: table => new
                {
                    WeekDayId = table.Column<int>(type: "int", nullable: false),
                    IsWorkingDay = table.Column<bool>(type: "bit", nullable: false),
                    OpeningTime = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ClosingTime = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClinicWorkingHours", x => x.WeekDayId);
                });

            migrationBuilder.InsertData(
                table: "ClinicWorkingHours",
                columns: new[] { "WeekDayId", "ClosingTime", "IsWorkingDay", "OpeningTime" },
                values: new object[,]
                {
                    { 1, "20:00:00", true, "08:00:00" },
                    { 2, "20:00:00", true, "08:00:00" },
                    { 3, "20:00:00", true, "08:00:00" },
                    { 4, "20:00:00", true, "08:00:00" },
                    { 5, "20:00:00", true, "08:00:00" },
                    { 6, "20:00:00", true, "08:00:00" },
                    { 7, "20:00:00", true, "08:00:00" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClinicWorkingHours");

            migrationBuilder.CreateTable(
                name: "ClinicSettings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ClosingTime = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    OpeningTime = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClinicSettings", x => x.Id);
                });

            migrationBuilder.InsertData(
                table: "ClinicSettings",
                columns: new[] { "Id", "ClosingTime", "OpeningTime" },
                values: new object[] { 1, "20:00:00", "08:00:00" });
        }
    }
}
