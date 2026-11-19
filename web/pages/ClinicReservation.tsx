"use client";

import { useMemo, useRef, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { useDoctorScheduleByDoctor, useSpecialtiesForSchedule } from "@/lib/query/useDoctorSchedule";
import { localized } from "@/lib/services/doctorSchedule";
import { useWorkingHours } from "@/lib/query/useSettings";
import SelectSlotDialog, { type SlotContext } from "@/components/reservation/SelectSlotDialog";
import AddReservationDialog, { type ReservationContext } from "@/components/reservation/AddReservationDialog";
import AddPatientDialog from "@/components/reservation/AddPatientDialog";
import { formatTime, formatTimeRange } from "@/lib/datetime";
import type { DoctorSchedule } from "@/lib/types";

const SPECIALTY_STYLE: Record<string, { bg: string; ink: string; dot: string }> = {
  "Internal Medicine": { bg: "#EAF6C9", ink: "#45600F", dot: "#45600F" },
  "باطنة": { bg: "#EAF6C9", ink: "#45600F", dot: "#45600F" },
  Pediatrics: { bg: "#FBEFD9", ink: "#8A5A14", dot: "#8A5A14" },
  "أطفال": { bg: "#FBEFD9", ink: "#8A5A14", dot: "#8A5A14" },
  Dermatology: { bg: "#FBE4E1", ink: "#9A3F33", dot: "#9A3F33" },
  "جلدية": { bg: "#FBE4E1", ink: "#9A3F33", dot: "#9A3F33" },
};
const FALLBACK_STYLE = { bg: "#E3E8EC", ink: "#3C4F62", dot: "#3C4F62" };

/* Inline SVGs instead of Unicode glyphs (⚕ rendered as a stray dollar-sign-
 * looking glyph in some fonts — not legible as "medical" at all). */
function IconAll() {
  return (<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><line x1="2" y1="5" x2="16" y2="5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="2" y1="9" x2="16" y2="9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="2" y1="13" x2="16" y2="13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
}
/** Stethoscope — the generic "doctor/internal medicine" symbol, not a plain
 *  "+" that reads as an add-button rather than a specialty. */
function IconInternal() {
  return (<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 2.5v4.2a2.6 2.6 0 0 0 5.2 0V2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M6.6 8.8v1.4a4 4 0 0 0 7.6.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="14.6" cy="10.4" r="1.6" stroke="currentColor" strokeWidth="1.5" /></svg>);
}
/** Baby bottle — unambiguous "children" symbol, not a generic smiley that
 *  could read as a mood/rating icon. */
function IconPediatrics() {
  return (<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="6.5" y="2.4" width="2" height="2" rx="0.4" stroke="currentColor" strokeWidth="1.3" /><path d="M6.1 5.2h2.8v1.3c1.1.3 1.9 1.2 1.9 2.3v4.2a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8V8.8c0-1.1.8-2 1.9-2.3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /><line x1="4.6" y1="10.4" x2="10.4" y2="10.4" stroke="currentColor" strokeWidth="1.2" /></svg>);
}
/** Magnifying glass over a spot — the standard "skin check" dermatology
 *  symbol, not a heart (which reads as cardiology). */
function IconDermatology() {
  return (<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="7.6" cy="7.6" r="4.3" stroke="currentColor" strokeWidth="1.6" /><circle cx="7.6" cy="7.6" r="1.3" fill="currentColor" /><line x1="10.8" y1="10.8" x2="15" y2="15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>);
}
/** Generic fallback for any specialty beyond the three with a dedicated
 *  icon above — bug fixed here: the rail used to be a hardcoded 3-entry
 *  list (+"all"), so a specialty added after these three (e.g. a new
 *  department with no custom icon yet) could never appear as a filter
 *  button at all, even though its doctors/schedules existed everywhere
 *  else. The rail is now built from the real specialty catalog. */
function IconSpecialtyGeneric() {
  return (<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.5" /><path d="M9 6v6M6 9h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>);
}
const SPECIALTY_ICON: Record<string, React.ReactNode> = {
  "Internal Medicine": <IconInternal />,
  Pediatrics: <IconPediatrics />,
  Dermatology: <IconDermatology />,
};

function toMinutes(hms: string): number {
  const [h, m] = hms.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
function fmt(mins: number): string {
  return `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}
const COL_WIDTH = 90;

function weekStrip(): { date: Date; dow: string; label: string }[] {
  const start = new Date();
  start.setDate(start.getDate() - start.getDay()); // back to Sunday
  const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { date: d, dow: dows[i], label: String(d.getDate()) };
  });
}

/** Clinic Reservation — the day-to-day booking grid, grouped by DOCTOR.
 *  getDoctorScheduleByDoctorName (NOT the same screen as /doctor-schedule —
 *  see README.md's 2026-11-11 correction). Matches ClinicReservationEN.dc.html:
 *  week-day strip, search, time-grid, and a vertical specialty icon-rail. */
export default function ClinicReservationPage() {
  const { t, locale } = useLocale();
  const week = useMemo(weekStrip, []);
  const todayIdx = useMemo(() => week.findIndex((d) => d.date.toDateString() === new Date().toDateString()), [week]);
  const [dayIdx, setDayIdx] = useState(Math.max(0, todayIdx));
  const [specialty, setSpecialty] = useState("all");
  const [search, setSearch] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const [slotCtx, setSlotCtx] = useState<SlotContext | null>(null);
  const [slotSchedule, setSlotSchedule] = useState<DoctorSchedule | null>(null);
  const [reservationCtx, setReservationCtx] = useState<ReservationContext | null>(null);
  const [showAddPatient, setShowAddPatient] = useState(false);

  const day = week[dayIdx].date.toISOString().slice(0, 10);
  // The icon-rail's `specialty` state is keyed by NAME (it doubles as the
  // lookup key for SPECIALTY_STYLE, matched against the API's own
  // SpecialityName field) — but the API filter wants a real SpecialityID,
  // so resolve name -> id from the catalog before sending it.
  const { data: specialtyList } = useSpecialtiesForSchedule();
  const specialtyId = specialty === "all" ? undefined : specialtyList?.find((s) => s.name === specialty)?.id;
  const specialtyRail = useMemo(
    () => [
      { key: "all", icon: <IconAll />, label: { ar: "الكل", en: "All" } },
      ...(specialtyList ?? []).map((s) => ({
        key: s.name,
        icon: SPECIALTY_ICON[s.name] ?? <IconSpecialtyGeneric />,
        label: { ar: s.nameAr || s.name, en: s.name },
      })),
    ],
    [specialtyList],
  );
  const { data: doctors, isLoading, error } = useDoctorScheduleByDoctor(day, specialtyId, search || undefined);
  const { data: workingHours } = useWorkingHours();
  useErrorToast(error);

  // Working hours are PER WEEKDAY now (/settings) — look up the row for
  // the day currently being viewed, by its JS getDay() (0=Sunday), which
  // matches the backend's WeekDayId convention (1=Sunday..7=Saturday) one
  // to one.
  const daySettings = workingHours?.find((w) => Number(w.weekDayId) === week[dayIdx].date.getDay() + 1);

  const allSchedules = useMemo(() => (doctors ?? []).flatMap((d) => d.schedules), [doctors]);
  // Full clinic day, one column per HALF-HOUR, shown whether or not that
  // slot has a booking — the default range is this day's own working
  // hours (/settings), extended outward only if a real schedule falls
  // outside it — matching /doctor-schedule's own grid. Bars still position
  // by exact minute (percentage math below), so e.g. a 1-hour 15:00–16:00
  // booking visibly SPANS the 15:00 and 15:30 columns instead of looking
  // confined to a single cell, which is exactly what whole-hour columns
  // did for any booking that happened to be exactly an hour long.
  const { windowStart, windowEnd, hours } = useMemo(() => {
    let start = daySettings ? toMinutes(daySettings.openingTime) : 8 * 60;
    let end = daySettings ? toMinutes(daySettings.closingTime) : 20 * 60;
    if (allSchedules.length > 0) {
      const starts = allSchedules.map((s) => toMinutes(s.intervalFrom));
      const ends = allSchedules.map((s) => toMinutes(s.intervalTo));
      start = Math.min(start, Math.floor(Math.min(...starts) / 30) * 30);
      end = Math.max(end, Math.ceil(Math.max(...ends) / 30) * 30);
    }
    const hrs: number[] = [];
    for (let m = start; m < end; m += 30) hrs.push(m);
    return { windowStart: start, windowEnd: end, hours: hrs };
  }, [allSchedules, daySettings]);
  const windowMinutes = windowEnd - windowStart;

  // Jumps to today and scrolls the grid so the current time is in view —
  // the canvas's "Time Now" button had no behaviour defined (a static
  // mockup never needs one); this is this app's own functional reading of it.
  // The scroll math is LTR-only — scrollLeft's sign/origin in RTL differs
  // across browsers, so in Arabic this reliably jumps the day but may not
  // land on the exact column; not worth the cross-browser special-casing
  // for a "nice to have" scroll-into-view.
  // Tap an open schedule bar — matches the subtitle's "Tap an open slot to
  // book a patient" (SelectSlotEN.dc.html → AddReservationEN.dc.html).
  const openSlotPicker = (s: DoctorSchedule) => {
    setSlotSchedule(s);
    setSlotCtx({
      doctorId: s.doctorId, doctorScheduleId: s.id, doctorName: s.doctorName, roomName: s.roomName,
      specialtyName: s.specialtyName, specialtyNameAr: s.specialtyNameAr, day, capacity: s.capacity, holdQuantity: s.holdQuantity,
    });
  };

  const goToTimeNow = () => {
    if (todayIdx >= 0 && dayIdx !== todayIdx) setDayIdx(todayIdx);
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const colIndex = Math.max(0, Math.floor((nowMin - windowStart) / 30));
    requestAnimationFrame(() => {
      gridRef.current?.scrollTo({ left: Math.max(0, colIndex * COL_WIDTH - COL_WIDTH), behavior: "smooth" });
    });
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("res.title")}</h1>
          <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{locale === "ar" ? "اضغط على خانة فاضية لحجز مريض" : "Tap an open slot to book a patient"}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn-pill" onClick={() => setShowAddPatient(true)}>{t("res.registerPatient")}</button>
          <button className="btn-pill" onClick={goToTimeNow}>{t("res.timeNow")}</button>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 20 }}>
        <button className="icon-btn" style={{ border: "1px solid var(--line)", borderRadius: 8 }} onClick={() => setDayIdx((i) => Math.max(0, i - 1))}>‹</button>
        <div style={{ display: "flex", gap: 6, overflowX: "auto" }}>
          {week.map((d, i) => (
            <button key={i} className={`day-pill${dayIdx === i ? " active" : ""}`} onClick={() => setDayIdx(i)}>
              <div style={{ fontSize: 10.5, opacity: 0.75 }}>{d.dow}</div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{d.label}</div>
            </button>
          ))}
        </div>
        <button className="icon-btn" style={{ border: "1px solid var(--line)", borderRadius: 8 }} onClick={() => setDayIdx((i) => Math.min(6, i + 1))}>›</button>
        {dayIdx === todayIdx && <span style={{ marginInlineStart: 10, fontSize: 12.5, fontWeight: 600, color: "var(--primary)" }}>{t("ticket.today")}</span>}
      </div>

      <input
        type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("res.searchDoctor")}
        style={{ boxSizing: "border-box", width: "100%", maxWidth: 320, padding: "10px 14px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 13.5, outline: "none", marginBottom: 20 }}
      />

      {daySettings && !daySettings.isWorkingDay && (
        <div className="banner-pending" style={{ marginBottom: 20 }}>{t("settings.closedNotice")}</div>
      )}

      <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
        <div ref={gridRef} className="sched-grid-wrap" style={{ flex: 1, minWidth: 0 }}>
          {isLoading && <p style={{ padding: 20, color: "var(--ink-soft)" }}>{t("common.loading")}</p>}
          {!isLoading && (doctors ?? []).length === 0 && <p style={{ padding: 20, color: "var(--ink-soft)" }}>{t("empty.generic")}</p>}
          {!isLoading && (doctors ?? []).length > 0 && (
            <div style={{ minWidth: 220 + hours.length * COL_WIDTH }}>
              <div style={{ display: "grid", gridTemplateColumns: `220px repeat(${hours.length}, ${COL_WIDTH}px)` }}>
                <div className="sched-head-label">{t("sched.doctor")}</div>
                {hours.map((h) => <div key={h} className="sched-head-cell" dir="ltr">{formatTime(fmt(h))}</div>)}
              </div>
              {(doctors ?? []).map((doc) => (
                <div key={doc.doctorId} style={{ display: "grid", gridTemplateColumns: "220px 1fr" }}>
                  <div className="sched-row-label">
                    <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: doc.schedules[0] ? (SPECIALTY_STYLE[doc.schedules[0].specialtyName] ?? FALLBACK_STYLE).dot : "var(--line)", flexShrink: 0 }} />
                      {doc.doctorName}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--ink-soft)", paddingInlineStart: 14 }}>
                      {/* A doctor can work in more than one room the same day
                          (e.g. a morning room and an afternoon room) —
                          naming just schedules[0]'s room implied that's
                          their only room. List every distinct one. */}
                      {doc.schedules[0]
                        ? `${localized({ name: doc.schedules[0].specialtyName, nameAr: doc.schedules[0].specialtyNameAr }, locale)} · ${[...new Set(doc.schedules.map((s) => s.roomName))].join(" · ")}`
                        : ""}
                    </span>
                  </div>
                  {/* This row's own grid (hour-line background) and the
                      absolutely-positioned bars overlay are siblings inside
                      a plain relative wrapper — NOT both items of the outer
                      row's grid. Mixing a fully-explicit grid item (the
                      overlay) with auto-placed siblings makes the browser
                      place the explicit one first and shove the auto-placed
                      items into brand new implicit columns off-screen (see
                      /doctor-schedule's own history of this exact bug). */}
                  <div style={{ position: "relative" }}>
                    <div style={{ display: "grid", gridTemplateColumns: `repeat(${hours.length}, ${COL_WIDTH}px)`, height: "100%" }}>
                      {hours.map((_, i) => <div key={i} className="sched-cell" />)}
                    </div>
                    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                      {doc.schedules.map((s) => {
                        const style = SPECIALTY_STYLE[s.specialtyName] ?? FALLBACK_STYLE;
                        const startPct = Math.max(0, (toMinutes(s.intervalFrom) - windowStart) / windowMinutes * 100);
                        const endPct = Math.min(100, (toMinutes(s.intervalTo) - windowStart) / windowMinutes * 100);
                        if (endPct <= startPct) return null;
                        // A bar used to say only the doctor's name — with
                        // more than one room per doctor, there was no way
                        // to tell WHICH room, or even what time, a given
                        // block was for without separately reading the
                        // column headers. Every bar now states its own
                        // room and time range outright.
                        const timeRange = formatTimeRange(s.intervalFrom, s.intervalTo);
                        return (
                          <button
                            key={s.id} type="button" className="sched-bar"
                            title={`${s.doctorName} · ${s.roomName} · ${timeRange}`}
                            style={{
                              position: "absolute", insetInlineStart: `${startPct}%`, width: `${endPct - startPct}%`,
                              top: 6, bottom: 6, minWidth: 20, marginInlineStart: 2, marginInlineEnd: 2,
                              boxSizing: "border-box", pointerEvents: "auto", background: style.bg, color: style.ink,
                              // A visible border (not just a margin-gap) so two
                              // back-to-back doctors — one ending exactly when
                              // the next starts — are never mistaken for one
                              // continuous block.
                              border: "1.5px solid var(--bg-surface, #fff)", cursor: "pointer", font: "inherit", textAlign: "start", display: "flex", flexDirection: "column",
                              justifyContent: "center", gap: 1, overflow: "hidden", borderRadius: 8, padding: "0 6px",
                            }}
                            onClick={() => openSlotPicker(s)}
                          >
                            <span style={{ whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden", fontWeight: 600 }}>{s.roomName}</span>
                            <span style={{ whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden", fontSize: 11, opacity: 0.85 }} dir="ltr">{timeRange}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ width: 52, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          {specialtyRail.map((s) => {
            const style = s.key === "all" ? { bg: "var(--primary-soft)", ink: "var(--ink)" } : SPECIALTY_STYLE[s.key] ?? FALLBACK_STYLE;
            const active = specialty === s.key;
            return (
              <button
                key={s.key} className="specialty-icon" onClick={() => setSpecialty(s.key)}
                title={locale === "ar" ? s.label.ar : s.label.en}
                aria-label={locale === "ar" ? s.label.ar : s.label.en}
                style={active ? { background: style.bg, color: style.ink, border: "none" } : undefined}
              >
                {s.icon}
              </button>
            );
          })}
        </div>
      </div>

      {slotCtx && slotSchedule && (
        <SelectSlotDialog
          ctx={slotCtx}
          onClose={() => { setSlotCtx(null); setSlotSchedule(null); }}
          onContinue={(serial) => {
            setReservationCtx({
              ...slotCtx, specialtyId: slotSchedule.specialtyId, roomId: slotSchedule.roomId, serial,
              examinationPrice: slotSchedule.examinationPrice, consultationPrice: slotSchedule.consultationPrice,
            });
            setSlotCtx(null);
            setSlotSchedule(null);
          }}
        />
      )}

      {reservationCtx && (
        <AddReservationDialog
          ctx={reservationCtx}
          onClose={() => setReservationCtx(null)}
          onBooked={() => setReservationCtx(null)}
        />
      )}

      {showAddPatient && (
        <AddPatientDialog onClose={() => setShowAddPatient(false)} onCreated={() => setShowAddPatient(false)} />
      )}
    </div>
  );
}
