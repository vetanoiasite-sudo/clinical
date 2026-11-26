/* Printable reservations report — opened in a new window and sent to the
 * browser's print dialog, where the user picks "Save as PDF".
 *
 * Replaces the server-side PDF for this screen: the API's minimal PDF writer
 * has no Arabic font, so every Arabic patient name came out as "???". The
 * browser renders Arabic (shaping, right-to-left) correctly. */
import type { TicketOrder } from "@/lib/types";

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function writePrintableReport(
  win: Window,
  opts: { rows: TicketOrder[]; from: string; to: string; locale: "ar" | "en"; currency: string },
): void {
  const ar = opts.locale === "ar";
  const L = ar
    ? { title: "تقرير الحجوزات", period: "الفترة", serial: "الرقم", patient: "المريض", doctor: "الطبيب", date: "التاريخ", amount: "المبلغ", status: "الحالة", total: "الإجمالي (بدون الملغي)", count: "عدد الحجوزات", completed: "مكتمل", cancelled: "ملغي", pending: "قيد الانتظار", empty: "لا توجد حجوزات في هذه الفترة" }
    : { title: "Reservations Report", period: "Period", serial: "Serial", patient: "Patient", doctor: "Doctor", date: "Date", amount: "Amount", status: "Status", total: "Total (excluding cancelled)", count: "Reservations", completed: "Completed", cancelled: "Cancelled", pending: "Pending", empty: "No reservations in this period" };

  const total = opts.rows.filter((r) => r.status !== "cancelled").reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const body = opts.rows.length === 0
    ? `<tr><td colspan="6" class="empty">${L.empty}</td></tr>`
    : opts.rows.map((r) => `<tr${r.status === "cancelled" ? ' class="cancelled"' : ""}>
        <td>#${esc(r.serial)}</td><td>${esc(r.patientName)}</td><td>${esc(r.doctorName)}</td>
        <td dir="ltr">${esc(r.createdAt?.slice(0, 10))}</td><td>${esc(r.amount)} ${esc(opts.currency)}</td><td>${L[r.status]}</td>
      </tr>`).join("");

  win.document.open();
  win.document.write(`<!doctype html><html lang="${opts.locale}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8">
<title>${L.title} ${esc(opts.from)} - ${esc(opts.to)}</title>
<style>
  body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #17211f; margin: 24px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .meta { color: #5b6b68; font-size: 13px; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  th, td { border: 1px solid #d9dfde; padding: 7px 9px; text-align: start; }
  th { background: #f1f4f3; font-weight: 600; }
  tr.cancelled td { color: #9aa3a2; text-decoration: line-through; }
  td.empty { text-align: center; color: #5b6b68; padding: 18px; }
  .summary { margin-top: 14px; display: flex; gap: 28px; font-size: 14px; font-weight: 600; }
  @media print { body { margin: 10mm; } thead { display: table-header-group; } tr { page-break-inside: avoid; } }
</style></head><body>
<h1>${L.title}</h1>
<div class="meta">${L.period}: <span dir="ltr">${esc(opts.from)} → ${esc(opts.to)}</span></div>
<table><thead><tr><th>${L.serial}</th><th>${L.patient}</th><th>${L.doctor}</th><th>${L.date}</th><th>${L.amount}</th><th>${L.status}</th></tr></thead>
<tbody>${body}</tbody></table>
<div class="summary"><span>${L.count}: ${opts.rows.length}</span><span>${L.total}: ${total} ${esc(opts.currency)}</span></div>
<script>window.onload = function () { setTimeout(function () { window.print(); }, 200); };</script>
</body></html>`);
  win.document.close();
}
