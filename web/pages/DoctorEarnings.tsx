"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getDoctorEarnings } from "@/lib/services/tickets";
import { localized } from "@/lib/services/doctorSchedule";
import { useSpecialtiesForSchedule } from "@/lib/query/useDoctorSchedule";
import DatePicker from "@/components/ui/DatePicker";

const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const selectStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10,
  border: "1.5px solid var(--line)", fontSize: 13.5, outline: "none", background: "#fff", color: "var(--ink)",
};
const filterLabelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, color: "var(--ink-soft)", textTransform: "uppercase", letterSpacing: "0.03em",
};

/** Doctor Earnings — each doctor's ticket count/revenue for a selected
 *  month and a selected year, side by side, with an optional custom date
 *  range as a third figure. Backed by GetDoctorEarnings
 *  (AnalyticsService.GetDoctorEarnings), which lists every doctor who has
 *  at least one schedule — zero-filled if they have no reservations in
 *  the selected window — same "show everyone, not just the busy ones"
 *  rule as the Tickets Dashboard's Categories panel. Gated behind
 *  view.adminScreens like the rest of the Tickets Dashboard / Reports
 *  group (see Sidebar.tsx). */
export default function DoctorEarningsPage() {
  const { t, locale } = useLocale();
  const now = new Date();

  const [specialtyId, setSpecialtyId] = useState<string | undefined>(undefined);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");

  const { data: specialties } = useSpecialtiesForSchedule();
  const monthNames = locale === "ar" ? AR_MONTHS : EN_MONTHS;
  const years = useMemo(() => Array.from({ length: 6 }, (_, i) => now.getFullYear() - 4 + i), [now]);

  const hasRange = Boolean(rangeFrom && rangeTo);
  const params = { year, month, specialtyId, from: rangeFrom || undefined, to: rangeTo || undefined };
  const { data: rows, isLoading, error } = useQuery({
    queryKey: qk.tickets.doctorEarnings(params),
    queryFn: () => getDoctorEarnings(params),
  });
  useErrorToast(error);

  const clearRange = () => { setRangeFrom(""); setRangeTo(""); };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("earnings.title")}</h1>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{t("earnings.subtitle")}</p>
      </div>

      <div style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)", padding: 16, marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 14 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={filterLabelStyle}>{t("earnings.specialty")}</span>
            <select value={specialtyId ?? ""} onChange={(e) => setSpecialtyId(e.target.value || undefined)} style={selectStyle}>
              <option value="">{locale === "ar" ? "كل التخصصات" : "All Specialties"}</option>
              {(specialties ?? []).map((s) => <option key={s.id} value={s.id}>{localized(s, locale)}</option>)}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={filterLabelStyle}>{locale === "ar" ? "الشهر" : "Month"}</span>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} style={selectStyle}>
              {monthNames.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={filterLabelStyle}>{locale === "ar" ? "السنة" : "Year"}</span>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={selectStyle}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        </div>

        <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-soft)", textTransform: "uppercase", letterSpacing: "0.03em", marginBottom: 8 }}>
            {locale === "ar" ? "فترة مخصصة (اختياري)" : "Custom Range (optional)"}
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <DatePicker value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value)} aria-label={locale === "ar" ? "من" : "From"} style={{ width: 170 }} />
            <span style={{ color: "var(--ink-soft)", fontSize: 13 }}>–</span>
            <DatePicker value={rangeTo} onChange={(e) => setRangeTo(e.target.value)} aria-label={locale === "ar" ? "إلى" : "To"} style={{ width: 170 }} />
            {hasRange && (
              <button type="button" className="btn" onClick={clearRange} style={{ padding: "8px 14px", fontSize: 13 }}>
                {locale === "ar" ? "مسح الفترة" : "Clear range"}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="table-scroll" style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)" }}>
        <div style={{ minWidth: hasRange ? 820 : 640 }}>
          <div style={{ display: "grid", gridTemplateColumns: hasRange ? "2fr 1.3fr 1.3fr 1.3fr 1.3fr" : "2fr 1.3fr 1.3fr 1.3fr", background: "#FAFBFB" }}>
            {[
              t("earnings.doctor"), t("earnings.specialty"),
              `${monthNames[month - 1]} ${year}`, String(year),
              ...(hasRange ? [`${rangeFrom} – ${rangeTo}`] : []),
            ].map((h) => (
              <div key={h} style={{ padding: "12px 16px", fontSize: 11, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>{h}</div>
            ))}
          </div>
          {isLoading && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("common.loading")}</div>}
          {!isLoading && (rows ?? []).length === 0 && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("empty.generic")}</div>}
          {(rows ?? []).map((d) => (
            <div key={d.doctorId} style={{ display: "grid", gridTemplateColumns: hasRange ? "2fr 1.3fr 1.3fr 1.3fr 1.3fr" : "2fr 1.3fr 1.3fr 1.3fr" }}>
              <div style={{ padding: "13px 16px", fontSize: 13, fontWeight: 600, borderBottom: "1px solid var(--line)" }}>
                {locale === "ar" ? d.doctorNameAr || d.doctorName : d.doctorName}
              </div>
              <div style={{ padding: "13px 16px", fontSize: 13, color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>
                {d.specialtyName ? localized({ name: d.specialtyName, nameAr: d.specialtyNameAr }, locale) : "—"}
              </div>
              <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>
                <span style={{ fontWeight: 600, color: "var(--primary)" }}>{d.monthSum}</span> {t("common.currency")}
                <span style={{ color: "var(--ink-soft)" }}> · {d.monthCount} {t("earnings.tickets")}</span>
              </div>
              <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>
                <span style={{ fontWeight: 600, color: "var(--primary)" }}>{d.yearSum}</span> {t("common.currency")}
                <span style={{ color: "var(--ink-soft)" }}> · {d.yearCount} {t("earnings.tickets")}</span>
              </div>
              {hasRange && (
                <div style={{ padding: "13px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>
                  <span style={{ fontWeight: 600, color: "var(--primary)" }}>{d.rangeSum}</span> {t("common.currency")}
                  <span style={{ color: "var(--ink-soft)" }}> · {d.rangeCount} {t("earnings.tickets")}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
