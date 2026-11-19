"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { can } from "@/lib/types";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getReportOrders, exportOrdersExcel, exportOrdersPdf } from "@/lib/services/reports";
import { Badge } from "@/components/ui/Badge";
import DatePicker from "@/components/ui/DatePicker";

/** Clinic Reservations Reports — matches ReportsEN.dc.html: filters, a
 *  status-badged orders table, and pagination. The on-screen list defaults
 *  to the signed-in user's own orders unless their role can see all
 *  creators (docs/DEEP_DIVE_ROLES_PERMISSIONS.md §4) — the export's own
 *  (stricter) scoping rule lives in lib/services/reports.ts, not here. */
export default function ReportsPage() {
  const { t, locale } = useLocale();
  const { user } = useAuth();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [exporting, setExporting] = useState<"xls" | "pdf" | null>(null);
  const canSeeAll = can(user?.role, "export.allCreators");
  // §4: the export respects whatever the on-screen Creator filter shows for
  // export.allCreators roles — there's no such filter built on this screen,
  // so that case passes no userId (same as the list query below, "everyone").
  const exportUserId = canSeeAll ? undefined : user?.userId;

  const params = { creatorId: canSeeAll ? undefined : user?.userId, from: fromDate || undefined, to: toDate || undefined, currentPage: page, numberOfItemsPerPage: perPage };
  const { data: orders, isLoading, error } = useQuery({ queryKey: qk.reports.orders(params), queryFn: () => getReportOrders(params) });
  useErrorToast(error);

  const runExport = async (kind: "xls" | "pdf") => {
    if (!fromDate || !toDate) {
      toast(t("common.completeFields"), "error");
      return;
    }
    // Open the tab synchronously, inside the click handler's own call stack —
    // opening it AFTER the `await` below (once the server has actually
    // returned a URL) is exactly the pattern browsers' popup blockers treat
    // as untrusted and silently block, since the user-gesture context is
    // gone by then. Point it at the real URL once the fetch resolves instead.
    const win = window.open("", "_blank", "noopener,noreferrer");
    setExporting(kind);
    try {
      const url = kind === "xls"
        ? await exportOrdersExcel({ from: fromDate, to: toDate, userId: exportUserId })
        : await exportOrdersPdf({ fromDate, toDate, userId: exportUserId });
      if (url && win) win.location.href = url;
      else { win?.close(); toast(t("empty.generic"), "error"); }
    } catch (err) {
      win?.close();
      toast(err instanceof Error ? err.message : t("empty.generic"), "error");
    } finally {
      setExporting(null);
    }
  };

  const headers = [locale === "ar" ? "الرقم" : "Serial", t("patient.clientName"), t("sched.doctor"), t("common.date"), locale === "ar" ? "المبلغ" : "Amount", locale === "ar" ? "الحالة" : "Status", t("ticket.creator")];
  const statusTone = { completed: "blue", pending: "amber", cancelled: "rose" } as const;
  const statusLabel = { completed: t("status.completed"), pending: t("status.pending"), cancelled: t("status.cancelled") } as const;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("report.title")}</h1>
            <span style={{ background: "var(--primary-soft)", color: "var(--primary)", fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 10 }}>{(orders ?? []).length} {t("report.items")}</span>
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--ink-soft)" }}>{locale === "ar" ? "كل تذاكر الحجز وحالتها" : "All reservation tickets and their status"}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="icon-btn" disabled={exporting !== null} onClick={() => runExport("xls")} style={{ width: 36, height: 36, borderRadius: 8, border: "1px solid var(--line)", fontSize: 12, fontWeight: 700, color: "#1C7A4B" }}>
            {exporting === "xls" ? <span className="spinner" /> : "XLS"}
          </button>
          <button className="icon-btn" disabled={exporting !== null} onClick={() => runExport("pdf")} style={{ width: 36, height: 36, borderRadius: 8, border: "1px solid var(--line)", fontSize: 12, fontWeight: 700, color: "#B23A3A" }}>
            {exporting === "pdf" ? <span className="spinner" /> : "PDF"}
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <input type="text" placeholder={locale === "ar" ? "بحث بالمريض أو الرقم" : "Search by patient or serial"}
          style={{ flex: "1 1 220px", boxSizing: "border-box", padding: "10px 14px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 13.5, outline: "none" }} />
        <DatePicker value={fromDate} onChange={(e) => setFromDate(e.target.value)} aria-label={locale === "ar" ? "من" : "From"} style={{ width: 170 }} />
        <DatePicker value={toDate} onChange={(e) => setToDate(e.target.value)} aria-label={locale === "ar" ? "إلى" : "To"} style={{ width: 170 }} />
        <select style={{ width: 180, boxSizing: "border-box", padding: "10px 14px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 13.5, outline: "none", background: "#fff", color: "var(--ink)" }}>
          <option>{locale === "ar" ? "كل العملاء" : "All Clients"}</option>
        </select>
      </div>

      <div className="table-scroll" style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)", marginBottom: 20 }}>
        <div style={{ minWidth: 760 }}>
        <div style={{ display: "grid", gridTemplateColumns: "0.8fr 1.4fr 1.4fr 0.9fr 0.9fr 1fr 1.2fr", background: "#FAFBFB" }}>
          {headers.map((h) => (
            <div key={h} style={{ padding: "12px 16px", fontSize: 11, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>{h}</div>
          ))}
        </div>
        {isLoading && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("common.loading")}</div>}
        {!isLoading && (orders ?? []).length === 0 && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("empty.orders")}</div>}
        {(orders ?? []).map((r) => (
          <div key={r.id} style={{ display: "grid", gridTemplateColumns: "0.8fr 1.4fr 1.4fr 0.9fr 0.9fr 1fr 1.2fr" }}>
            <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)", color: "var(--ink-soft)" }}>#{r.serial}</div>
            <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.patientName}</div>
            <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.doctorName}</div>
            <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.createdAt?.slice(0, 10)}</div>
            <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.amount} {t("common.currency")}</div>
            <div style={{ padding: "13px 16px", borderBottom: "1px solid var(--line)" }}><Badge tone={statusTone[r.status]}>{statusLabel[r.status]}</Badge></div>
            <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)", color: "var(--ink-soft)" }}>{r.creatorName}</div>
          </div>
        ))}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--ink-soft)" }}>
          {t("report.perPage")}
          <select value={perPage} onChange={(e) => setPerPage(Number(e.target.value))}
            style={{ boxSizing: "border-box", padding: "6px 10px", borderRadius: 8, border: "1.5px solid var(--line)", fontSize: 13, outline: "none", background: "#fff", color: "var(--ink)" }}>
            <option value={20}>20</option><option value={50}>50</option><option value={100}>100</option>
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button className="icon-btn" style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid var(--line)" }} onClick={() => setPage((p) => Math.max(1, p - 1))}>‹</button>
          <span style={{ fontSize: 13, color: "var(--ink-soft)" }}>{t("report.page")} {page}</span>
          <button className="icon-btn" style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid var(--line)" }} onClick={() => setPage((p) => p + 1)}>›</button>
        </div>
      </div>
    </div>
  );
}
