"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getDashboardHeader, getTopDoctors, getByCategories, getTicketsExcelUrl, getTicketsPdfUrl } from "@/lib/services/tickets";
import { localized } from "@/lib/services/doctorSchedule";
import DatePicker from "@/components/ui/DatePicker";

type PeriodKey = "day" | "month" | "year" | "duration";

/** Reservation Tickets Dashboard — matches TicketsDashboardEN.dc.html:
 *  period tabs, a collapsible Categories list, the selected category's
 *  doctor breakdown, and Top Doctors. Per docs/DEEP_DIVE_ROLES_PERMISSIONS.md
 *  §3 this screen has NO "my data vs all data" default scoping — the
 *  Creator filter starts at "all" for everyone. */
export default function TicketsDashboardPage() {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const [period, setPeriod] = useState<PeriodKey>("day");
  const [categoryIdx, setCategoryIdx] = useState(0);
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [exporting, setExporting] = useState<"xls" | "pdf" | null>(null);

  const now = new Date();
  const headerParams = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };

  const toIso = (d: Date) => d.toISOString().slice(0, 10);
  // The real app's own period-to-date-range mapping
  // (SalesOfferDashboardByType's `updateDates()`): Day and Month narrow a
  // day-or-month window ending today, Year spans the whole year, and
  // Custom Range is an explicit range with no default — needs its own
  // picker, which this screen otherwise has no UI for.
  const exportRange = useMemo(() => {
    const today = toIso(now);
    if (period === "day") return { from: today, to: today };
    if (period === "month") return { from: toIso(new Date(now.getFullYear(), now.getMonth(), 1)), to: today };
    if (period === "year") return { from: toIso(new Date(now.getFullYear(), 0, 1)), to: today };
    return { from: customFrom, to: customTo };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, customFrom, customTo]);

  const runExport = async (kind: "xls" | "pdf") => {
    const { from, to } = exportRange;
    if (!from || !to) {
      toast(t("common.completeFields"), "error");
      return;
    }
    // Open synchronously within the click handler's call stack (see
    // Reports.tsx's runExport for why) and point it at the real URL once
    // the fetch resolves, instead of opening a new tab after the `await`.
    const win = window.open("", "_blank", "noopener,noreferrer");
    setExporting(kind);
    try {
      const url = kind === "xls" ? await getTicketsExcelUrl({ from, to }) : await getTicketsPdfUrl({ fromDate: from, toDate: to });
      if (url && win) win.location.href = url;
      else { win?.close(); toast(t("empty.generic"), "error"); }
    } catch (err) {
      win?.close();
      toast(err instanceof Error ? err.message : t("empty.generic"), "error");
    } finally {
      setExporting(null);
    }
  };

  const { data: header, error: headerError } = useQuery({ queryKey: qk.tickets.dashboard(headerParams), queryFn: () => getDashboardHeader(headerParams) });
  useErrorToast(headerError);
  const { data: topDoctors, error: topError } = useQuery({ queryKey: qk.tickets.topDoctors(headerParams), queryFn: () => getTopDoctors(headerParams) });
  useErrorToast(topError);
  const { data: categories, error: catError } = useQuery({ queryKey: qk.tickets.categories(headerParams), queryFn: () => getByCategories(headerParams) });
  useErrorToast(catError);

  const periods: { key: PeriodKey; label: string; data?: { count: number; sum: number } }[] = [
    { key: "day", label: t("ticket.today"), data: header?.day },
    { key: "month", label: locale === "ar" ? "الشهر" : "Month", data: header?.month },
    { key: "year", label: locale === "ar" ? "السنة" : "Year", data: header?.year },
    { key: "duration", label: t("ticket.customRange"), data: header?.duration },
  ];

  const selected = (categories ?? [])[categoryIdx];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("ticket.title")}</h1>
          <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{locale === "ar" ? "نظرة عامة على أداء العيادة" : "Clinic performance overview"}</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select style={{ boxSizing: "border-box", padding: "10px 12px", borderRadius: 8, border: "1.5px solid var(--line)", fontSize: 13, outline: "none", background: "#fff", color: "var(--ink)" }}>
            <option>{locale === "ar" ? "كل المنشئين" : "All Creators"}</option>
          </select>
          <button className="icon-btn" disabled={exporting !== null} onClick={() => runExport("xls")} style={{ width: 36, height: 36, borderRadius: 8, border: "1px solid var(--line)", fontSize: 12, fontWeight: 700, color: "#1C7A4B" }}>
            {exporting === "xls" ? <span className="spinner" /> : "XLS"}
          </button>
          <button className="icon-btn" disabled={exporting !== null} onClick={() => runExport("pdf")} style={{ width: 36, height: 36, borderRadius: 8, border: "1px solid var(--line)", fontSize: 12, fontWeight: 700, color: "#B23A3A" }}>
            {exporting === "pdf" ? <span className="spinner" /> : "PDF"}
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 28, borderBottom: "1px solid var(--line)", paddingBottom: 2, marginBottom: 20, overflowX: "auto" }}>
        {periods.map((p) => (
          <button key={p.key} onClick={() => setPeriod(p.key)}
            style={{ background: "none", border: "none", cursor: "pointer", padding: "0 0 12px", textAlign: "start", borderBottom: `2px solid ${period === p.key ? "var(--primary)" : "transparent"}`, color: period === p.key ? "var(--primary)" : "var(--ink)", flexShrink: 0, whiteSpace: "nowrap" }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{p.label}</div>
            <div style={{ fontSize: 11.5, color: "var(--ink-soft)", marginTop: 2 }}>{p.data?.sum ?? 0} {t("common.currency")} · {p.data?.count ?? 0} {locale === "ar" ? "تذكرة" : "tickets"}</div>
          </button>
        ))}
      </div>

      {period === "duration" && (
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 20 }}>
          <DatePicker value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} aria-label={locale === "ar" ? "من" : "From"} style={{ width: 170 }} />
          <span style={{ color: "var(--ink-soft)", fontSize: 13 }}>–</span>
          <DatePicker value={customTo} onChange={(e) => setCustomTo(e.target.value)} aria-label={locale === "ar" ? "إلى" : "To"} style={{ width: 170 }} />
        </div>
      )}

      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ width: 230, flexShrink: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          <button onClick={() => setCategoriesOpen((v) => !v)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "none", border: "none", cursor: "pointer", padding: "0 2px 2px", fontSize: 12, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink-soft)" }}>
            {t("ticket.categories")}
            <span style={{ display: "inline-block", transition: "transform .15s", transform: categoriesOpen ? "none" : "rotate(-90deg)" }}>▾</span>
          </button>
          {categoriesOpen && (categories ?? []).map((c, i) => (
            <button key={c.name} onClick={() => setCategoryIdx(i)}
              style={{ textAlign: "start", padding: "12px 14px", borderRadius: 10, cursor: "pointer", background: categoryIdx === i ? "var(--primary-soft)" : "#fff", border: `1px solid ${categoryIdx === i ? "var(--primary)" : "var(--line)"}` }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, display: "block" }}>{localized({ name: c.name, nameAr: c.nameAr }, locale)}</span>
              <span style={{ fontSize: 11.5, color: "var(--ink-soft)", marginTop: 3, display: "block" }}>{c.sum} {t("common.currency")} · {c.count} {locale === "ar" ? "تذكرة" : "tickets"}</span>
            </button>
          ))}
          {categoriesOpen && (categories ?? []).length === 0 && <p style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>{t("empty.generic")}</p>}
        </div>

        <div style={{ flex: "1 1 400px", minWidth: 300, border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", background: "var(--surface)" }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--line)", fontSize: 14, fontWeight: 600 }}>{selected ? localized({ name: selected.name, nameAr: selected.nameAr }, locale) : t("empty.generic")}</div>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1.2fr", background: "#FAFBFB" }}>
            {[t("sched.doctor"), locale === "ar" ? "المرضى" : "Patients", locale === "ar" ? "التذاكر" : "Tickets", locale === "ar" ? "الإجمالي" : "Total"].map((h) => (
              <div key={h} style={{ padding: "10px 16px", fontSize: 11, fontWeight: 600, color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>{h}</div>
            ))}
          </div>
          {selected && selected.doctors.length > 0 && selected.doctors.map((doc) => (
            <div key={doc.doctorId} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1.2fr" }}>
              <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{doc.doctorName}</div>
              <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{doc.patientsCount}</div>
              <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{doc.ticketsCount}</div>
              <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)", fontWeight: 600, color: "var(--primary)" }}>{doc.totalSum} {t("common.currency")}</div>
            </div>
          ))}
          {selected && selected.doctors.length === 0 && <div style={{ padding: 16, fontSize: 13, color: "var(--ink-soft)" }}>{t("empty.generic")}</div>}
          {!selected && <div style={{ padding: 16, fontSize: 13, color: "var(--ink-soft)" }}>{t("empty.generic")}</div>}
        </div>

        <div style={{ width: 320, flexShrink: 0, border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", background: "var(--surface)" }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--line)", fontSize: 14, fontWeight: 600 }}>{t("ticket.topDoctors")}</div>
          {(topDoctors ?? []).length === 0 && <div style={{ padding: 16, fontSize: 13, color: "var(--ink-soft)" }}>{t("empty.generic")}</div>}
          {(topDoctors ?? []).map((d) => (
            <div key={d.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 18px", borderBottom: "1px solid var(--line)" }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>{d.name}</span>
              <span style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>{d.sum} {t("common.currency")} · {d.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
