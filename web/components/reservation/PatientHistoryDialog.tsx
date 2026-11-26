"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getReservations } from "@/lib/services/reservations";
import type { PatientRecord } from "@/lib/services/patients";

/** Patient visit history — every (non-cancelled) booking the patient has
 *  had: when, with which doctor, in which specialty/room, what kind of
 *  visit and the fee. Used for follow-up: see at a glance who the patient's
 *  doctor is and when they were last examined. */
export default function PatientHistoryDialog({ patient, onClose }: { patient: PatientRecord; onClose: () => void }) {
  const { t, locale } = useLocale();
  const ar = locale === "ar";

  const { data, isLoading, error } = useQuery({
    queryKey: qk.reservations.history(patient.id),
    queryFn: () => getReservations({ patientId: patient.id, numberOfItemsPerPage: 1000 }),
  });
  useErrorToast(error);

  const visits = useMemo(
    () => [...(data ?? [])].sort((a, b) => (b.reservationDate.localeCompare(a.reservationDate)) || (b.serial - a.serial)),
    [data],
  );
  const today = new Date().toISOString().slice(0, 10);
  const past = visits.filter((v) => v.reservationDate <= today);
  const upcoming = visits.filter((v) => v.reservationDate > today);
  const last = past[0];
  const doctors = Array.from(new Set(visits.map((v) => v.doctorName).filter(Boolean)));

  const typeLabel = (v?: string) =>
    v === "Examination" ? t("reservation.typeExam") : v === "Consultation" ? t("reservation.typeConsult") : v || "—";
  const specialty = (v: { specialtyName?: string; specialtyNameAr?: string }) =>
    (ar ? v.specialtyNameAr || v.specialtyName : v.specialtyName || v.specialtyNameAr) || "—";

  const card = (label: string, value: string) => (
    <div style={{ flex: "1 1 150px", border: "1px solid var(--line)", borderRadius: 12, padding: "12px 14px", background: "var(--surface)" }}>
      <div style={{ fontSize: 12, color: "var(--ink-soft)", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{value}</div>
    </div>
  );

  const headers = [
    t("common.date"), ar ? "الطبيب" : "Doctor", ar ? "التخصص" : "Specialty", ar ? "نوع الزيارة" : "Visit",
    ar ? "رقم الحجز" : "Serial", ar ? "الغرفة" : "Room", ar ? "الرسوم" : "Fee",
  ];
  const cols = "1fr 1.3fr 1fr 0.9fr 0.7fr 1fr 0.8fr";

  return (
    <Dialog title={`${ar ? "سجل زيارات" : "Visit history"} — ${patient.clientName}`} onClose={onClose} size="xl"
      footer={<button className="btn" onClick={onClose} type="button">{ar ? "إغلاق" : "Close"}</button>}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        {card(ar ? "عدد الزيارات" : "Total visits", String(past.length))}
        {card(ar ? "آخر كشف" : "Last visit", last ? last.reservationDate : "—")}
        {card(ar ? "طبيب آخر زيارة" : "Last doctor", last?.doctorName || "—")}
        {card(ar ? "حجوزات قادمة" : "Upcoming", upcoming.length ? `${upcoming.length} · ${upcoming[upcoming.length - 1].reservationDate}` : "—")}
      </div>
      {doctors.length > 0 && (
        <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--ink-soft)" }}>
          {ar ? "الأطباء المتابعون: " : "Doctors seen: "}<strong style={{ color: "var(--ink)" }}>{doctors.join("، ")}</strong>
        </p>
      )}

      <div className="table-scroll" style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)" }}>
        <div style={{ minWidth: 680 }}>
          <div style={{ display: "grid", gridTemplateColumns: cols, background: "#FAFBFB" }}>
            {headers.map((h) => (
              <div key={h} style={{ padding: "10px 12px", fontSize: 11, fontWeight: 600, color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>{h}</div>
            ))}
          </div>
          {isLoading && <div style={{ padding: 16, color: "var(--ink-soft)" }}>{t("common.loading")}</div>}
          {!isLoading && visits.length === 0 && (
            <div style={{ padding: 16, color: "var(--ink-soft)" }}>{ar ? "لا توجد زيارات سابقة لهذا المريض" : "No visits yet for this patient"}</div>
          )}
          {visits.map((v) => {
            const future = v.reservationDate > today;
            const cell: React.CSSProperties = { padding: "11px 12px", fontSize: 13, borderBottom: "1px solid var(--line)" };
            return (
              <div key={v.id} style={{ display: "grid", gridTemplateColumns: cols, background: future ? "#F6FAF8" : undefined }}>
                <div style={cell} dir="ltr">
                  {v.reservationDate}
                  {future && <span style={{ fontSize: 11, color: "var(--primary)", marginInlineStart: 6 }}>{ar ? "قادم" : "upcoming"}</span>}
                </div>
                <div style={{ ...cell, fontWeight: 600 }}>{v.doctorName || "—"}</div>
                <div style={cell}>{specialty(v)}</div>
                <div style={cell}>{typeLabel(v.visitType)}</div>
                <div style={cell}>#{v.serial}</div>
                <div style={cell}>{v.roomName || "—"}</div>
                <div style={cell}>{v.amount ?? 0} {t("common.currency")}</div>
              </div>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
