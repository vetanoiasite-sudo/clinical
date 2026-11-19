using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NewGarasClinical.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTreasuryAnalyticsAdmin : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Active",
                table: "Specialities",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "Description",
                table: "Specialities",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "PosNumbers",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Number = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PosNumbers", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "DailyTreasuries",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PosNumberId = table.Column<int>(type: "int", nullable: false),
                    IsOpeningBalance = table.Column<bool>(type: "bit", nullable: false),
                    OpeningBalance = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    ClosingBalance = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    CreatedById = table.Column<long>(type: "bigint", nullable: false),
                    CreationDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ClosingDate = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DailyTreasuries", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DailyTreasuries_PosNumbers_PosNumberId",
                        column: x => x.PosNumberId,
                        principalTable: "PosNumbers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                table: "PosNumbers",
                columns: new[] { "Id", "Number" },
                values: new object[] { 1, "POS-1" });

            migrationBuilder.UpdateData(
                table: "Specialities",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "Active", "Description" },
                values: new object[] { true, null });

            migrationBuilder.UpdateData(
                table: "Specialities",
                keyColumn: "Id",
                keyValue: 2,
                columns: new[] { "Active", "Description" },
                values: new object[] { true, null });

            migrationBuilder.UpdateData(
                table: "Specialities",
                keyColumn: "Id",
                keyValue: 3,
                columns: new[] { "Active", "Description" },
                values: new object[] { true, null });

            migrationBuilder.CreateIndex(
                name: "IX_DailyTreasuries_PosNumberId",
                table: "DailyTreasuries",
                column: "PosNumberId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DailyTreasuries");

            migrationBuilder.DropTable(
                name: "PosNumbers");

            migrationBuilder.DropColumn(
                name: "Active",
                table: "Specialities");

            migrationBuilder.DropColumn(
                name: "Description",
                table: "Specialities");
        }
    }
}
