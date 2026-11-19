using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NewGarasClinical.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddDoctorPercentageType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PercentageTypeId",
                table: "Users",
                type: "int",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 1L,
                column: "PercentageTypeId",
                value: null);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PercentageTypeId",
                table: "Users");
        }
    }
}
