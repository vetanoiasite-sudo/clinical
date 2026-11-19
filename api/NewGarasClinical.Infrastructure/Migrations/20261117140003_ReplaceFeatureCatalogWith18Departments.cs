using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace NewGarasClinical.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ReplaceFeatureCatalogWith18Departments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "inpatient");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "insurance");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "inventory");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "lab");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "radiology");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "surgery");

            migrationBuilder.InsertData(
                table: "ClinicFeatures",
                columns: new[] { "FeatureKey", "IsEnabled" },
                values: new object[,]
                {
                    { "accounts", false },
                    { "analysisLab", false },
                    { "contracts", false },
                    { "dataAnalysis", false },
                    { "emergency", false },
                    { "historyPatient", false },
                    { "hotelRooms", false },
                    { "hr", false },
                    { "internal", false },
                    { "operations", false },
                    { "outpatient", true },
                    { "patientAffairs", false },
                    { "physio", false },
                    { "posBazaar", false },
                    { "rays", false },
                    { "stores", false }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "accounts");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "analysisLab");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "contracts");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "dataAnalysis");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "emergency");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "historyPatient");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "hotelRooms");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "hr");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "internal");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "operations");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "outpatient");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "patientAffairs");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "physio");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "posBazaar");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "rays");

            migrationBuilder.DeleteData(
                table: "ClinicFeatures",
                keyColumn: "FeatureKey",
                keyValue: "stores");

            migrationBuilder.InsertData(
                table: "ClinicFeatures",
                columns: new[] { "FeatureKey", "IsEnabled" },
                values: new object[,]
                {
                    { "inpatient", false },
                    { "insurance", false },
                    { "inventory", false },
                    { "lab", false },
                    { "radiology", false },
                    { "surgery", false }
                });
        }
    }
}
