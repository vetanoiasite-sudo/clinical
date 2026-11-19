using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NewGarasClinical.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddRoomSpeciality : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "SpecialityId",
                table: "Rooms",
                type: "int",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SpecialityId",
                table: "Rooms");
        }
    }
}
