using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NewGarasClinical.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddBilingualLookupsAndDoctorSpecialty : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "NameAr",
                table: "WeekDays",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SpecialityId",
                table: "Users",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameAr",
                table: "Specialities",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameAr",
                table: "PercentageTypes",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameAr",
                table: "DoctorScheduleStatuses",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameAr",
                table: "Branches",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "Branches",
                keyColumn: "Id",
                keyValue: 1,
                column: "NameAr",
                value: "الفرع الرئيسي");

            migrationBuilder.UpdateData(
                table: "DoctorScheduleStatuses",
                keyColumn: "Id",
                keyValue: 1,
                column: "NameAr",
                value: "نشط");

            migrationBuilder.UpdateData(
                table: "DoctorScheduleStatuses",
                keyColumn: "Id",
                keyValue: 2,
                column: "NameAr",
                value: "غير نشط");

            migrationBuilder.UpdateData(
                table: "PercentageTypes",
                keyColumn: "Id",
                keyValue: 1,
                column: "NameAr",
                value: "نسبة");

            migrationBuilder.UpdateData(
                table: "PercentageTypes",
                keyColumn: "Id",
                keyValue: 2,
                column: "NameAr",
                value: "مبلغ ثابت");

            migrationBuilder.UpdateData(
                table: "Specialities",
                keyColumn: "Id",
                keyValue: 1,
                column: "NameAr",
                value: "باطنة");

            migrationBuilder.UpdateData(
                table: "Specialities",
                keyColumn: "Id",
                keyValue: 2,
                column: "NameAr",
                value: "أطفال");

            migrationBuilder.UpdateData(
                table: "Specialities",
                keyColumn: "Id",
                keyValue: 3,
                column: "NameAr",
                value: "جلدية");

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 1L,
                column: "SpecialityId",
                value: null);

            migrationBuilder.UpdateData(
                table: "WeekDays",
                keyColumn: "Id",
                keyValue: 1,
                column: "NameAr",
                value: "الأحد");

            migrationBuilder.UpdateData(
                table: "WeekDays",
                keyColumn: "Id",
                keyValue: 2,
                column: "NameAr",
                value: "الإتنين");

            migrationBuilder.UpdateData(
                table: "WeekDays",
                keyColumn: "Id",
                keyValue: 3,
                column: "NameAr",
                value: "الثلاثاء");

            migrationBuilder.UpdateData(
                table: "WeekDays",
                keyColumn: "Id",
                keyValue: 4,
                column: "NameAr",
                value: "الأربعاء");

            migrationBuilder.UpdateData(
                table: "WeekDays",
                keyColumn: "Id",
                keyValue: 5,
                column: "NameAr",
                value: "الخميس");

            migrationBuilder.UpdateData(
                table: "WeekDays",
                keyColumn: "Id",
                keyValue: 6,
                column: "NameAr",
                value: "الجمعة");

            migrationBuilder.UpdateData(
                table: "WeekDays",
                keyColumn: "Id",
                keyValue: 7,
                column: "NameAr",
                value: "السبت");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "NameAr",
                table: "WeekDays");

            migrationBuilder.DropColumn(
                name: "SpecialityId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "NameAr",
                table: "Specialities");

            migrationBuilder.DropColumn(
                name: "NameAr",
                table: "PercentageTypes");

            migrationBuilder.DropColumn(
                name: "NameAr",
                table: "DoctorScheduleStatuses");

            migrationBuilder.DropColumn(
                name: "NameAr",
                table: "Branches");
        }
    }
}
