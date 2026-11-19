"use client";

import { useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { useScheduleTableByWeek, useSpecialtiesForSchedule } from "@/lib/query/useDoctorSchedule";
import { formatTimeRange } from "@/lib/datetime";
import { localized } from "@/lib/services/doctorSchedule";

const SPECIALTY_STYLE: Record<string, { bg: string; ink: string; dot: string }> = {
  "Internal Medicine": { bg: "#EAF6C9", ink: "#45600F", dot: "#45600F" },
  "باطنة": { bg: "#EAF6C9", ink: "#45600F", dot: "#45600F" },
  Pediatrics: { bg: "#FBEFD9", ink: "#8A5A14", dot: "#8A5A14" },
  "أطفال": { bg: "#FBEFD9", ink: "#8A5A14", dot: "#8A5A14" },
  Dermatology: { bg: "#FBE4E1", ink: "#9A3F33", dot: "#9A3F33" },
  "جلدية": { bg: "#FBE4E1", ink: "#9A3F33", dot: "#9A3F33" },
};
const FALLBACK_STYLE = { bg: "#E3E8EC", ink: "#3C4F62", dot: "#3C4F62" };
const DOW_KEYS = ["day.sunday", "day.monday", "day.tuesday", "day.wednesday", "day.thursday", "day.friday", "day.saturday"];

function weekRange(): { from: string; to: string } {
  const start = new Date();
  start.setDate(start.getDate() - start.getDay());
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

/** External Ticket Schedule Table — read-only weekly doctor-availability
 *  grid. Matches ExternalScheduleEN.dc.html: Date + Doctor Specialty +
 *  Doctor Name + Branch Name filters, 7-day-by-doctor grid. */
export default function ExternalSchedulePage() {
  const { t, locale } = useLocale();
  const [specialty, setSpecialty] = useState<string | undefined>();
  const { from, to } = weekRange();

  const { data: rows, isLoading, error } = useScheduleTableByWeek({ dateFrom: from, dateTo: to, specialtyId: specialty });
  useErrorToast(error);
  const { data: specialties } = useSpecialtiesForSchedule();

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("ext.title")}</h1>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{t("ext.subtitle")} · {from} – {to}</p>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-soft)", textTransform: "uppercase", letterSpacing: "0.03em" }}>{t("common.date")}</span>
          <input type="text" defaultValue={from} style={{ width: 140, boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 13.5, outline: "none" }} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-soft)", textTransform: "uppercase", letterSpacing: "0.03em" }}>{t("ext.doctorSpecialty")}</span>
          <select value={specialty ?? ""} onChange={(e) => setSpecialty(e.target.value || undefined)}
            style={{ width: 170, boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 13.5, outline: "none", background: "#fff", color: "var(--ink)" }}>
            <option value="">{locale === "ar" ? "كل التخصصات" : "All Specialties"}</option>
            {(specialties ?? []).map((s) => <option key={s.id} value={s.id}>{localized(s, locale)}</option>)}
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-soft)", textTransform: "uppercase", letterSpacing: "0.03em" }}>{t("ext.doctorName")}</span>
          <select style={{ width: 170, boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 13.5, outline: "none", background: "#fff", color: "var(--ink)" }}>
            <option>{locale === "ar" ? "كل الأطباء" : "All Doctors"}</option>
          </select>
        </label>
      </div>

      <div className="sched-grid-wrap">
        {isLoading && <p style={{ padding: 20, color: "var(--ink-soft)" }}>{t("common.loading")}</p>}
        {!isLoading && (rows ?? []).length === 0 && <p style={{ padding: 20, color: "var(--ink-soft)" }}>{t("empty.generic")}</p>}
        {!isLoading && (rows ?? []).length > 0 && (
          <div style={{ minWidth: 220 + 7 * 110 }}>
            <div style={{ display: "grid", gridTemplateColumns: "220px repeat(7, 1fr)" }}>
              <div className="sched-head-label">{t("sched.doctor")}</div>
              {DOW_KEYS.map((k) => <div key={k} className="sched-head-cell">{t(k)}</div>)}
            </div>
            {(rows ?? []).map((row) => {
              // Specialty lives on the row itself here (DoctorSpecialityName) —
              // the real weekly model has no per-slot specialty at all, unlike
              // the by-room/by-doctor grids (docs/API_DOCUMENTATION.md's
              // doctor_schedule_by_week_model.dart cross-check, 2026-11-12).
              const style = SPECIALTY_STYLE[row.specialtyName] ?? FALLBACK_STYLE;
              return (
                <div key={row.doctorName} style={{ display: "grid", gridTemplateColumns: "220px repeat(7, 1fr)" }}>
                  <div className="sched-row-label">
                    <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: style.dot, flexShrink: 0 }} />
                      {row.doctorName}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--ink-soft)", paddingInlineStart: 14 }}>{localized({ name: row.specialtyName, nameAr: row.specialtyNameAr }, locale)}</span>
                  </div>
                  {row.days.slice(0, 7).map((day, i) => (
                    <div key={i} style={{ padding: "10px 6px", textAlign: "center", borderBottom: "1px solid var(--line)", borderInlineStart: "1px solid var(--line)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }}>
                      {day.slots.length === 0 ? (
                        <span style={{ fontSize: 13, color: "#C7CECD" }}>—</span>
                      ) : (
                        // A doctor can work more than one slot the same day
                        // (e.g. a different room later on) — show every slot,
                        // not just the first, or the others silently vanish.
                        day.slots.map((slot) => (
                          <span key={slot.id} dir="ltr" style={{ fontSize: 12, fontWeight: 600, padding: "6px 8px", borderRadius: 8, background: style.bg, color: style.ink, whiteSpace: "nowrap" }}>
                            {formatTimeRange(slot.intervalFrom, slot.intervalTo)}
                          </span>
                        ))
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
