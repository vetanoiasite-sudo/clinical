"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import Combobox from "@/components/ui/Combobox";
import { Field } from "@/components/ui/Field";
import DatePicker from "@/components/ui/DatePicker";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getDoctorOptions } from "@/lib/services/doctors";
import { getReservations, getReservedSerials, moveReservationListToAnotherSchedule } from "@/lib/services/reservations";
import { getDoctorScheduleFlat } from "@/lib/services/doctorSchedule";
import { formatTimeRange } from "@/lib/datetime";
import type { DoctorSchedule } from "@/lib/types";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Re-assigns a serial to each selected reservation against a target
 *  schedule's already-reserved serials — ported verbatim from
 *  `adjustAndConvertSerials` in clinical_provider.dart: process
 *  reservations sorted by their OWN current serial, keep it if free,
 *  otherwise bump by +1 until a free one is found (and reserve that for
 *  the rest of this batch too, so two moved reservations never collide
 *  with each other). */
function reassignSerials(reservations: { id: string; serial: number }[], targetReservedSerials: number[]): { reservationId: string; serial: number }[] {
  const used = new Set(targetReservedSerials);
  const sorted = [...reservations].sort((a, b) => a.serial - b.serial);
  return sorted.map((r) => {
    let serial = r.serial;
    while (used.has(serial)) serial++;
    used.add(serial);
    return { reservationId: r.id, serial };
  });
}

/** Move Reservations — matches MoveReservationEN/AR.dc.html, a two-step
 *  flow re-confirmed against `move_reservation_from_schedule.dart`:
 *  1. Pick which of today's reservations under this schedule to move
 *     (Examination + Consultation only, same `ReservationTyps` filter the
 *     real screen uses).
 *  2. Pick a new doctor (same specialty only, same as Move-to-Doctor) and
 *     a date, search for that doctor's schedules that day, pick one. */
export default function MoveReservationDialog({ schedule, onClose }: { schedule: DoctorSchedule; onClose: () => void }) {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newDoctorId, setNewDoctorId] = useState<string>();
  const [newDoctorName, setNewDoctorName] = useState("");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [targetDate, setTargetDate] = useState(today());
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>();
  const [error, setError] = useState("");

  const { data: reservations, isLoading: resLoading, error: resError } = useQuery({
    queryKey: qk.reservations.movable(schedule.id),
    queryFn: () => getReservations({
      doctorId: schedule.doctorId, specialtyId: schedule.specialtyId, startDate: today(), endDate: today(),
      reservationTypes: "Consultation,Examination", doctorScheduleId: schedule.id,
    }),
  });
  useErrorToast(resError);

  const { data: doctorOptions, isFetching: doctorsLoading } = useQuery({
    queryKey: qk.doctors.options({ specialtyId: schedule.specialtyId, searchKey: doctorSearch || undefined }),
    queryFn: () => getDoctorOptions(schedule.specialtyId, doctorSearch || undefined),
  });
  const comboDoctorOptions = (() => {
    const base = (doctorOptions ?? []).filter((d) => d.id !== schedule.doctorId);
    if (newDoctorId && newDoctorName && !base.some((d) => d.id === newDoctorId)) return [{ id: newDoctorId, name: newDoctorName }, ...base];
    return base;
  })();

  const { data: targetSchedules, isFetching: schedulesLoading } = useQuery({
    queryKey: ["doctorScheduleFlat", newDoctorId, targetDate],
    queryFn: () => getDoctorScheduleFlat({ doctorId: newDoctorId, dayDate: targetDate }),
    enabled: !!newDoctorId && !!targetDate,
  });

  const toggle = (id: string) => setSelected((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const selectedReservations = useMemo(
    () => (reservations ?? []).filter((r) => selected.has(r.id)).map((r) => ({ id: r.id, serial: r.serial })),
    [reservations, selected],
  );

  const mutation = useMutation({
    mutationFn: async () => {
      const targetReserved = await getReservedSerials({ doctorId: newDoctorId, doctorScheduleId: selectedScheduleId, dayDate: targetDate });
      const reassigned = reassignSerials(selectedReservations, targetReserved);
      await moveReservationListToAnotherSchedule({
        reservations: reassigned, oldScheduleId: schedule.id, newScheduleId: selectedScheduleId!, newReservationDate: targetDate,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.reservations.all });
      qc.invalidateQueries({ queryKey: qk.doctorSchedule.all });
      toast(t("move.title"), "success");
      onClose();
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedReservations.length === 0 || !selectedScheduleId) {
      setError(t("common.completeFields"));
      return;
    }
    setError("");
    mutation.mutate();
  };

  return (
    <Dialog
      title={t("move.title")}
      onClose={onClose}
      size="xl"
      footer={
        <>
          <span style={{ fontSize: 13, color: "var(--ink-soft)", marginInlineEnd: "auto" }}>{t("move.selectedCount", { n: selectedReservations.length })}</span>
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <span className="spinner" /> : t("move.title")}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="col" style={{ gap: "var(--space-4)" }}>
        {error && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>{error}</div>}
        <p style={{ margin: 0, fontSize: 13, color: "var(--ink-soft)" }}>
          {locale === "ar" ? "من" : "From"}: {schedule.doctorName} · {schedule.roomName} · <span dir="ltr">{formatTimeRange(schedule.intervalFrom, schedule.intervalTo)}</span> · {today()}
        </p>

        <div className="row" style={{ gap: "var(--space-4)", alignItems: "flex-start" }}>
          <div className="col" style={{ gap: "var(--space-2)", flex: 1 }}>
            <span style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", color: "var(--ink-soft)" }}>{t("move.selectReservations")}</span>
            <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", maxHeight: 280, overflowY: "auto" }}>
              {resLoading && <div style={{ padding: 16, color: "var(--ink-soft)" }}>{t("common.loading")}</div>}
              {!resLoading && (reservations ?? []).length === 0 && <div style={{ padding: 16, color: "var(--ink-soft)" }}>{t("empty.generic")}</div>}
              {(reservations ?? []).map((r) => {
                const checked = selected.has(r.id);
                return (
                  <div key={r.id} onClick={() => toggle(r.id)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderBottom: "1px solid var(--line)", cursor: "pointer", background: checked ? "var(--primary-soft)" : "#FFF" }}>
                    <span style={{ width: 18, height: 18, borderRadius: 5, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#FFF", background: checked ? "var(--primary)" : "#FFF", border: checked ? "none" : "1.5px solid var(--line)" }}>
                      {checked ? "✓" : ""}
                    </span>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{r.patientName}</div>
                      <div style={{ fontSize: 12, color: "var(--ink-soft)" }}>{locale === "ar" ? "تذكرة" : "Serial"} #{r.serial}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="col" style={{ gap: "var(--space-2)", flex: 1 }}>
            <span style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", color: "var(--ink-soft)" }}>{t("move.moveTo")}</span>
            <div className="row" style={{ gap: 8 }}>
              <div style={{ flex: 1 }}>
                <Combobox
                  options={comboDoctorOptions.map((d) => ({ value: d.id, label: d.name }))}
                  value={newDoctorId}
                  onChange={(v) => {
                    setNewDoctorId(v);
                    setSelectedScheduleId(undefined);
                    setNewDoctorName(v ? comboDoctorOptions.find((d) => d.id === v)?.name ?? "" : "");
                  }}
                  onSearch={setDoctorSearch}
                  loading={doctorsLoading}
                  placeholder={t("move.newDoctor")}
                />
              </div>
              <DatePicker value={targetDate} onChange={(e) => { setTargetDate(e.target.value); setSelectedScheduleId(undefined); }} style={{ width: 170 }} />
            </div>
            <span style={{ fontSize: 11.5, color: "var(--ink-soft)" }}>{t("move.sameSpecialtyHint")}</span>

            <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", maxHeight: 220, overflowY: "auto" }}>
              {!newDoctorId && <div style={{ padding: 16, color: "var(--ink-soft)", fontSize: 13 }}>{t("move.newDoctor")}</div>}
              {newDoctorId && schedulesLoading && <div style={{ padding: 16, color: "var(--ink-soft)" }}>{t("common.loading")}</div>}
              {newDoctorId && !schedulesLoading && (targetSchedules ?? []).length === 0 && <div style={{ padding: 16, color: "var(--ink-soft)" }}>{t("empty.generic")}</div>}
              {(targetSchedules ?? []).map((s) => {
                const active = selectedScheduleId === s.id;
                return (
                  <div key={s.id} onClick={() => setSelectedScheduleId(s.id)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 14px", borderBottom: "1px solid var(--line)", cursor: "pointer", background: active ? "var(--primary-soft)" : "#FFF" }}>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{s.doctorName}</div>
                      <div style={{ fontSize: 12, color: "var(--ink-soft)" }}><span dir="ltr">{formatTimeRange(s.intervalFrom, s.intervalTo)}</span> · {s.roomName}</div>
                    </div>
                    <span style={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0, border: active ? "5px solid var(--primary)" : "1.5px solid var(--line)" }} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
