"use client";

import { useMemo, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { useDoctorScheduleByRoom, useSpecialtiesForSchedule, useWeekDays } from "@/lib/query/useDoctorSchedule";
import { localized } from "@/lib/services/doctorSchedule";
import { useWorkingHours } from "@/lib/query/useSettings";
import RoomDialog from "@/components/doctorSchedule/RoomDialog";
import ScheduleDialog from "@/components/doctorSchedule/ScheduleDialog";
import AddDoctorDialog from "@/components/doctorSchedule/AddDoctorDialog";
import AddSpecialtyDialog from "@/components/doctorSchedule/AddSpecialtyDialog";
import { formatTime, formatTimeRange } from "@/lib/datetime";
import type { DoctorSchedule, Room } from "@/lib/types";

const SPECIALTY_STYLE: Record<string, { bg: string; ink: string; dot: string }> = {
  "Internal Medicine": { bg: "#EAF6C9", ink: "#45600F", dot: "#45600F" },
  "باطنة": { bg: "#EAF6C9", ink: "#45600F", dot: "#45600F" },
  Pediatrics: { bg: "#FBEFD9", ink: "#8A5A14", dot: "#8A5A14" },
  "أطفال": { bg: "#FBEFD9", ink: "#8A5A14", dot: "#8A5A14" },
  Dermatology: { bg: "#FBE4E1", ink: "#9A3F33", dot: "#9A3F33" },
  "جلدية": { bg: "#FBE4E1", ink: "#9A3F33", dot: "#9A3F33" },
};
const FALLBACK_STYLE = { bg: "#E3E8EC", ink: "#3C4F62", dot: "#3C4F62" };

function toMinutes(hms: string): number {
  const [h, m] = hms.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
function fmt(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
const EN_WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function weekDayIdFor(date: Date, weekDays: { id: string; name: string }[] | undefined): string | undefined {
  const name = EN_WEEKDAY_NAMES[date.getDay()];
  return weekDays?.find((w) => w.name === name)?.id;
}
const AR_DOW_FULL = ["الأحد", "الإتنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
/** Egypt's week starts Saturday — same order as the Weekday dropdown
 *  (GetWeekDaysDdl), so the strip and the Add Schedule form agree. */
function weekStrip(): { date: Date; dayIndex: number }[] {
  const start = new Date();
  start.setDate(start.getDate() - ((start.getDay() + 1) % 7)); // back to Saturday
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { date: d, dayIndex: d.getDay() };
  });
}

/** Doctors Schedule — admin setup, grouped by ROOM. Matches
 *  DoctorScheduleEN.dc.html exactly: a time-axis grid per room, with each
 *  schedule rendered as a coloured bar spanning its slots (NOT a generic
 *  data table — see README.md's 2026-11-12 design-fidelity correction). */
export default function DoctorSchedulePage() {
  const { t, locale } = useLocale();
  const week = useMemo(weekStrip, []);
  const todayIdx = useMemo(() => week.findIndex((d) => d.date.toDateString() === new Date().toDateString()), [week]);
  const [dayIdx, setDayIdx] = useState(Math.max(0, todayIdx));
  const day = week[dayIdx].date.toISOString().slice(0, 10);
  const [specialty, setSpecialty] = useState("all");
  const [roomDialog, setRoomDialog] = useState<{ open: boolean; room?: Room }>({ open: false });
  const [scheduleDialog, setScheduleDialog] = useState<{
    open: boolean; schedule?: DoctorSchedule; initial?: { roomId?: string; intervalFrom?: string; weekDayId?: string };
  }>({ open: false });
  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [showAddSpecialty, setShowAddSpecialty] = useState(false);

  const { data, isLoading, error } = useDoctorScheduleByRoom(day);
  const { data: weekDays } = useWeekDays();
  const { data: specialtyCatalog } = useSpecialtiesForSchedule();
  const { data: workingHours } = useWorkingHours();
  useErrorToast(error);

  const rooms = data?.rooms ?? [];
  const allSchedules = useMemo(() => rooms.flatMap((r) => r.schedules), [rooms]);

  // Working hours are PER WEEKDAY now (/settings) — look up the row for
  // the day currently being viewed, by its JS getDay() (0=Sunday), which
  // matches the backend's WeekDayId convention (1=Sunday..7=Saturday) one
  // to one.
  const daySettings = workingHours?.find((w) => Number(w.weekDayId) === week[dayIdx].date.getDay() + 1);

  // Full clinic day, one column per HALF-HOUR, shown whether or not that
  // slot has a booking — the default range is this day's own working
  // hours (/settings — some clinics open 8–5, others 10–8pm, and some
  // days differ from others), extended outward only if a real schedule
  // falls outside it. Appointments still position by exact minute
  // (percentage math below), so e.g. a 1-hour 15:00–16:00 booking visibly
  // SPANS the 15:00 and 15:30 columns instead of looking confined to a
  // single cell — which is exactly what happened with whole-hour columns,
  // where a 1-hour booking exactly filled one column and read as "stuck
  // in just that cell".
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

  // The schedule rows only carry the specialty's ENGLISH name (the backend's
  // SpecialityName field) — the catalog is the only place that also has
  // NameAr, so look it up there by name to render the filter/label text in
  // the current locale instead of always English.
  const specialtyLabel = useMemo(() => {
    const byName = new Map((specialtyCatalog ?? []).map((c) => [c.name, c]));
    return (name: string) => localized(byName.get(name) ?? { name }, locale);
  }, [specialtyCatalog, locale]);

  // Bug fixed here: this used to collect specialties only from the
  // schedules actually loaded for the day currently being viewed — so a
  // specialty whose doctor isn't scheduled on today's weekday (e.g. a
  // newly added department with only a Sunday/Monday slot) silently had
  // no filter chip at all while viewing any other day. The chip row is
  // the catalog itself (same `useSpecialtiesForSchedule()` every other
  // screen's specialty picker reads from), not a by-product of today's data.
  const specialties = useMemo(() => (specialtyCatalog ?? []).map((c) => c.name), [specialtyCatalog]);

  const visibleRooms = specialty === "all" ? rooms : rooms.map((r) => ({ ...r, schedules: r.schedules.filter((s) => s.specialtyName === specialty) }));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 22 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("sched.title")}</h1>
          <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{t("sched.subtitleByRoom")} · {day}</p>
        </div>
        {/* No toolbar "Add Schedule" button — Room and Weekday are read-only
            inside that dialog now, so the only way in is clicking a grid
            cell, which supplies both. */}
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn-pill" onClick={() => setShowAddDoctor(true)}>{t("doctor.addTitle")}</button>
          <button className="btn-pill" onClick={() => setShowAddSpecialty(true)}>{t("specialty.addTitle")}</button>
          <button className="btn-pill" onClick={() => setRoomDialog({ open: true })}>{t("sched.addRoom")}</button>
        </div>
      </div>

      {/* Day name only — no calendar date number. This is a WEEKLY
          RECURRING schedule (WeekDayId-based), not a specific day's
          booking list, so "which day of the month" has no meaning here;
          only "which day of the week" does. */}
      <div className="row" style={{ gap: 6, overflowX: "auto", marginBottom: 22 }}>
        {week.map((d, i) => (
          <button key={i} className={`day-pill${dayIdx === i ? " active" : ""}`} onClick={() => setDayIdx(i)}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{locale === "ar" ? AR_DOW_FULL[d.dayIndex] : EN_WEEKDAY_NAMES[d.dayIndex]}</div>
          </button>
        ))}
      </div>

      {daySettings && !daySettings.isWorkingDay && (
        <div className="banner-pending" style={{ marginBottom: 22 }}>{t("settings.closedNotice")}</div>
      )}

      {specialties.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 22 }}>
          <button className={`sched-pill${specialty === "all" ? " active" : ""}`} onClick={() => setSpecialty("all")}>{locale === "ar" ? "كل التخصصات" : "All Specialties"}</button>
          {specialties.map((s) => (
            <button key={s} className={`sched-pill${specialty === s ? " active" : ""}`} onClick={() => setSpecialty(s)}>{specialtyLabel(s)}</button>
          ))}
        </div>
      )}

      {isLoading && <p style={{ color: "var(--ink-soft)" }}>{t("common.loading")}</p>}

      {!isLoading && visibleRooms.length === 0 && (
        <div className="sched-grid-wrap" style={{ padding: 40, textAlign: "center", color: "var(--ink-soft)" }}>{t("empty.generic")}</div>
      )}

      {!isLoading && visibleRooms.length > 0 && (
        <div className="sched-grid-wrap">
          <div style={{ minWidth: 220 + hours.length * 90 }}>
            <div style={{ display: "grid", gridTemplateColumns: `220px repeat(${hours.length}, 90px)` }}>
              <div className="sched-head-label">{t("sched.doctor")}</div>
              {hours.map((h) => (
                <div key={h} className="sched-head-cell" dir="ltr">{formatTime(fmt(h))}</div>
              ))}
            </div>

            {visibleRooms.map((room) => (
              <div key={room.roomId} style={{ display: "grid", gridTemplateColumns: "220px 1fr" }}>
                <div className="sched-row-label">
                  <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: room.schedules[0] ? (SPECIALTY_STYLE[room.schedules[0].specialtyName] ?? FALLBACK_STYLE).dot : "var(--line)", flexShrink: 0 }} />
                    {room.roomName}
                  </span>
                  <span style={{ fontSize: 12, color: "var(--ink-soft)", paddingInlineStart: 14 }}>
                    {/* A room can host several different doctors through the
                        day (that's the whole point of this screen) — naming
                        just schedules[0]'s doctor here implied the room
                        "belongs" to them. List the distinct specialties
                        actually scheduled instead. */}
                    {room.schedules.length > 0
                      ? [...new Set(room.schedules.map((s) => s.specialtyName))].map(specialtyLabel).join(" · ")
                      : t("empty.generic")}
                  </span>
                </div>
                {/* This cell's own grid (for the hourly click-targets) and the
                    absolutely-positioned bars overlay are siblings inside a
                    plain relative wrapper — NOT both items of the outer
                    row's grid. Mixing a fully-explicit grid item (the old
                    overlay) with auto-placed siblings made the browser place
                    the explicit one first and shove the auto-placed hour
                    buttons into brand new implicit columns off-screen. */}
                <div style={{ position: "relative" }}>
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(${hours.length}, 90px)`, height: "100%" }}>
                    {hours.map((h, i) => (
                      <button
                        key={i} type="button" className="sched-cell" title={t("sched.addSchedule")}
                        onClick={() => setScheduleDialog({
                          open: true,
                          initial: { roomId: room.roomId, intervalFrom: fmt(h), weekDayId: weekDayIdFor(week[dayIdx].date, weekDays) },
                        })}
                      />
                    ))}
                  </div>
                  {/* Positioned by exact minute (not snapped to an hour
                      column), so a 10:30 start renders from the middle of
                      the "10:00" column instead of jumping to the next line. */}
                  <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                  {room.schedules.map((s) => {
                    const style = SPECIALTY_STYLE[s.specialtyName] ?? FALLBACK_STYLE;
                    const startPct = Math.max(0, (toMinutes(s.intervalFrom) - windowStart) / windowMinutes * 100);
                    const endPct = Math.min(100, (toMinutes(s.intervalTo) - windowStart) / windowMinutes * 100);
                    if (endPct <= startPct) return null;
                    const timeRange = formatTimeRange(s.intervalFrom, s.intervalTo);
                    return (
                      <button
                        key={s.id} type="button" className="sched-bar"
                        style={{
                          position: "absolute", insetInlineStart: `${startPct}%`, width: `${endPct - startPct}%`,
                          top: 6, bottom: 6, minWidth: 20, marginInlineStart: 2, marginInlineEnd: 2,
                          boxSizing: "border-box", pointerEvents: "auto", background: style.bg, color: style.ink,
                          // A visible border (not just a margin-gap) so two
                          // back-to-back doctors in the same room — one
                          // ending exactly when the next starts — are never
                          // mistaken for one continuous block.
                          border: "1.5px solid var(--bg-surface, #fff)", cursor: "pointer", font: "inherit", textAlign: "start", display: "flex",
                          flexDirection: "column", justifyContent: "center", gap: 1, overflow: "hidden", borderRadius: 8, padding: "0 6px",
                        }}
                        onClick={() => setScheduleDialog({ open: true, schedule: s })}
                      >
                        {/* The bar's own time range, always — so the
                            appointment's real span never depends on reading
                            column headers (which only label whole hours). */}
                        <span style={{ whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{s.doctorName}</span>
                        <span style={{ whiteSpace: "nowrap", fontSize: 11, opacity: 0.85 }} dir="ltr">{timeRange}</span>
                      </button>
                    );
                  })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {roomDialog.open && <RoomDialog room={roomDialog.room} onClose={() => setRoomDialog({ open: false })} />}
      {scheduleDialog.open && (
        <ScheduleDialog schedule={scheduleDialog.schedule} initial={scheduleDialog.initial} onClose={() => setScheduleDialog({ open: false })} />
      )}
      {showAddDoctor && <AddDoctorDialog onClose={() => setShowAddDoctor(false)} />}
      {showAddSpecialty && <AddSpecialtyDialog onClose={() => setShowAddSpecialty(false)} />}
    </div>
  );
}
