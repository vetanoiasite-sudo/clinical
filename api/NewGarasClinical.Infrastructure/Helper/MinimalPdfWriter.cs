using System.Text;

namespace NewGarasClinical.Infrastructure.Helper
{
    /// <summary>Hand-rolled minimal single-page PDF writer — just enough to
    /// produce a real, valid PDF (correct xref table) for report exports
    /// without pulling in a PDF library for one text page.</summary>
    public static class MinimalPdfWriter
    {
        public static byte[] WriteTextPage(IEnumerable<string> lines)
        {
            string Escape(string s) => s.Replace("\\", "\\\\").Replace("(", "\\(").Replace(")", "\\)");

            var sb = new StringBuilder();
            sb.Append("BT /F1 12 Tf 50 760 Td\n");
            foreach (var line in lines)
            {
                sb.Append($"({Escape(line)}) Tj 0 -16 Td\n");
            }
            sb.Append("ET");
            var content = sb.ToString();

            var objects = new List<string>
            {
                "<< /Type /Catalog /Pages 2 0 R >>",
                "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
                "<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>",
                "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
                $"<< /Length {Encoding.ASCII.GetByteCount(content)} >>\nstream\n{content}\nendstream",
            };

            var output = new StringBuilder();
            output.Append("%PDF-1.4\n");
            var offsets = new int[objects.Count + 1];
            for (var i = 0; i < objects.Count; i++)
            {
                offsets[i + 1] = Encoding.ASCII.GetByteCount(output.ToString());
                output.Append($"{i + 1} 0 obj\n{objects[i]}\nendobj\n");
            }

            var xrefStart = Encoding.ASCII.GetByteCount(output.ToString());
            output.Append($"xref\n0 {objects.Count + 1}\n");
            output.Append("0000000000 65535 f \n");
            for (var i = 1; i <= objects.Count; i++)
            {
                output.Append($"{offsets[i]:D10} 00000 n \n");
            }
            output.Append($"trailer\n<< /Size {objects.Count + 1} /Root 1 0 R >>\nstartxref\n{xrefStart}\n%%EOF");

            return Encoding.ASCII.GetBytes(output.ToString());
        }
    }
}
