using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace NewGarasClinical.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddClinicFeatures : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ClinicFeatures",
                columns: table => new
                {
                    FeatureKey = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    IsEnabled = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClinicFeatures", x => x.FeatureKey);
                });

            migrationBuilder.InsertData(
                table: "ClinicFeatures",
                columns: new[] { "FeatureKey", "IsEnabled" },
                values: new object[,]
                {
                    { "inpatient", false },
                    { "insurance", false },
                    { "inventory", false },
                    { "lab", false },
                    { "pharmacy", false },
                    { "purchasing", false },
                    { "radiology", false },
                    { "surgery", false }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClinicFeatures");
        }
    }
}
