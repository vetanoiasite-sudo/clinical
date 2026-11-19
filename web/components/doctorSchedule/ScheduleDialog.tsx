"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import Combobox from "@/components/ui/Combobox";
import { Field, Input, Select } from "@/components/ui/Field";
import TimePicker from "@/components/ui/TimePicker";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { qk } from "@/lib/query/keys";
import {
  useWeekDays, useRoomOptions, useBranches, useDoctorOptions,
  useSpecialtiesForSchedule,
} from "@/lib/query/useDoctorSchedule";
import { addDoctorSchedule, updateDoctorSchedule, localized } from "@/lib/services/doctorSchedule";
import AddDoctorDialog from "@/components/doctorSchedule/AddDoctorDialog";
import MoveDoctorScheduleDialog from "@/components/doctorSchedule/MoveDoctorScheduleDialog";
import MoveReservationDialog from "@/components/doctorSchedule/MoveReservationDialog";
import type { DoctorSchedule } from "@/lib/types";

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
function today(): string {
  return new Date().toISOString().slice(0, 10);
}
function addMinutes(hm: string, minutes: number): string {
  const [h, m] = hm.split(":").map(Number);
  const total = ((h || 0) * 60 + (m || 0) + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Add/Edit Doctor Schedule — matches AddDoctorScheduleEN/AR.dc.html.
 *  Doctor, specialty, and start date are locked in edit mode UNCONDITIONALLY
 *  (confirmed from add_doctor_schedule.dart: the dropdown/date-picker only
 *  opens `if (widget.scheduleDate.id.isEmpty)` — not conditional on whether
 *  the schedule already has reservations, despite the canvas's subtitle
 *  text implying that nuance). The nested "+" next to Doctor opens the
 *  plain Add Doctor dialog, which now also carries a specialty field — when
 *  that doctor's own specialty is set, picking them here prefills (not
 *  locks) this schedule's Specialty, since a doctor can still be scheduled
 *  under a different specialty if needed. Branch Name's "+" (real app:
 *  `AddEditBranchWeb`) stays out of scope — no canvas screen for it, and
 *  branch management is its own HR module. In edit mode, also offers "Move
 *  to Another Doctor" and "Move Reservations" for this same schedule,
 *  matching the two dedicated dialogs the real app opens from here.
 *  `initial` prefills Room/start time/weekday from the grid cell clicked to
 *  open this dialog — the ONLY way to add a schedule now (no toolbar
 *  button), so Room and Weekday are always already known and shown as a
 *  read-only line, never as editable dropdowns. Status, Branch, and the
 *  validity date range (Start/End Date) have no field at all either: Status
 *  defaults to active, Branch auto-picks the (only) branch, and the date
 *  range defaults to today–+1 year — none of that is worth asking for on
 *  every single schedule. Percentage Type also has no field — like
 *  Specialty, it's the doctor's own attribute (set at Add Doctor time) and
 *  just rides along silently with whichever doctor is picked. */
export default function ScheduleDialog({ schedule, initial, onClose }: {
  schedule?: DoctorSchedule;
  initial?: { roomId?: string; intervalFrom?: string; weekDayId?: string };
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();
  const isEdit = !!schedule;

  const [doctorId, setDoctorId] = useState(schedule?.doctorId ?? "");
  const [doctorName, setDoctorName] = useState(schedule?.doctorName ?? "");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [specialtyId, setSpecialtyId] = useState(schedule?.specialtyId ?? "");
  // Status has no field — a new schedule just starts active, matching the
  // server's own default when StatusId is left out.
  const [statusId] = useState(schedule?.statusId ?? "");
  const [percentageTypeId, setPercentageTypeId] = useState(schedule?.percentageTypeId ?? "");
  const [roomId] = useState(schedule?.roomId ?? initial?.roomId ?? "");
  const [weekDayId] = useState(schedule?.weekDayId ?? initial?.weekDayId ?? "");
  // Branch has no field either — every schedule belongs to the one branch
  // this clinic has, so it's picked automatically once the list loads.
  const [branchId, setBranchId] = useState(schedule?.branchId ?? "");
  const [holdQuantity, setHoldQuantity] = useState(String(schedule?.holdQuantity ?? 0));
  const [capacity, setCapacity] = useState(String(schedule?.capacity ?? ""));
  const [examinationPrice, setExaminationPrice] = useState(String(schedule?.examinationPrice ?? ""));
  const [consultationPrice, setConsultationPrice] = useState(String(schedule?.consultationPrice ?? ""));
  // Start/End Date have no field — the validity range matters far less than
  // the actual appointment time, so it just defaults silently (today for a
  // year) instead of asking on every schedule.
  const [startDate] = useState(schedule?.startDate ?? today());
  const [endDate] = useState(schedule?.endDate ?? addDays(today(), 365));
  const [intervalFrom, setIntervalFrom] = useState(schedule?.intervalFrom?.slice(0, 5) ?? initial?.intervalFrom ?? "00:00");
  const [intervalTo, setIntervalTo] = useState(schedule?.intervalTo?.slice(0, 5) ?? (initial?.intervalFrom ? addMinutes(initial.intervalFrom, 60) : "23:59"));
  const [error, setError] = useState("");
  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [showMoveDoctor, setShowMoveDoctor] = useState(false);
  const [showMoveReservations, setShowMoveReservations] = useState(false);

  const { data: weekDays } = useWeekDays();
  const { data: rooms } = useRoomOptions();
  const { data: branches } = useBranches();
  const { data: doctorOptions, isFetching: doctorsLoading } = useDoctorOptions(doctorSearch || undefined);
  const { data: specialtyOptions } = useSpecialtiesForSchedule(doctorId || undefined);

  // The single branch this clinic has — picked automatically, not asked for.
  useEffect(() => {
    if (!branchId && branches && branches.length > 0) setBranchId(branches[0].id);
  }, [branches, branchId]);

  const roomName = rooms?.find((r) => r.id === roomId)?.name ?? "";
  const weekDayName = weekDays?.find((w) => w.id === weekDayId) ? localized(weekDays.find((w) => w.id === weekDayId)!, locale) : "";

  const comboDoctorOptions = (() => {
    const base = doctorOptions ?? [];
    if (doctorId && doctorName && !base.some((d) => d.id === doctorId)) return [{ id: doctorId, name: doctorName }, ...base];
    return base;
  })();

  const mutation = useMutation({
    mutationFn: async () => {
      const from = `${intervalFrom}:00`, to = `${intervalTo}:00`;
      if (isEdit) {
        await updateDoctorSchedule({
          id: schedule!.id, capacity: Number(capacity), intervalFrom: from, intervalTo: to,
          consultationPrice: Number(consultationPrice), statusId, endDate, roomId,
          percentageTypeId: percentageTypeId || undefined, examinationPrice: Number(examinationPrice),
          weekDayId: weekDayId || undefined, holdQuantity: Number(holdQuantity),
        });
        return;
      }
      await addDoctorSchedule({
        doctorId, capacity: Number(capacity), intervalFrom: from, intervalTo: to,
        consultationPrice: Number(consultationPrice), statusId: statusId || undefined, startDate, endDate, roomId,
        percentageTypeId: percentageTypeId || undefined, examinationPrice: Number(examinationPrice),
        weekDayId: weekDayId || undefined, specialtyId: specialtyId || undefined,
        holdQuantity: Number(holdQuantity), branchId: branchId || undefined,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.doctorSchedule.all });
      toast(isEdit ? t("action.saveChanges") : t("sched.addMode"), "success");
      onClose();
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId || !capacity.trim() || !examinationPrice.trim() || !consultationPrice.trim() || (!isEdit && (!doctorId || !specialtyId))) {
      setError(t("common.completeFields"));
      return;
    }
    setError("");
    mutation.mutate();
  };

  return (
    <Dialog
      title={isEdit ? t("sched.editMode") : t("sched.addMode")}
      onClose={onClose}
      size="lg"
      footer={
        <>
          {isEdit && (
            <>
              <button className="btn" onClick={() => setShowMoveReservations(true)} type="button">{t("move.title")}</button>
              <button className="btn" onClick={() => setShowMoveDoctor(true)} type="button">{t("sched.moveToDoctor")}</button>
            </>
          )}
          <span style={{ marginInlineStart: "auto" }} />
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <span className="spinner" /> : isEdit ? t("action.saveChanges") : t("sched.addMode")}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="col" style={{ gap: "var(--space-4)" }}>
        {error && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>{error}</div>}
        {isEdit && <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-soft)" }}>{t("sched.lockedHint")}</p>}

        {/* Room + weekday are already decided by whichever grid cell opened
            this dialog — shown here for confirmation only, never editable. */}
        <div className="row" style={{ gap: 8, padding: "8px 12px", background: "var(--bg-subtle)", borderRadius: "var(--radius-base)", fontSize: 13.5, fontWeight: 600, color: "var(--text-heading)" }}>
          <span>{roomName}</span>
          {weekDayName && <><span style={{ color: "var(--text-muted)" }}>·</span><span>{weekDayName}</span></>}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-3)" }}>
          <Field label={t("sched.doctor")} required={!isEdit}>
            {isEdit ? (
              <Input value={doctorName} disabled />
            ) : (
              <div className="row" style={{ gap: 6 }}>
                <div style={{ flex: 1 }}>
                  <Combobox
                    options={comboDoctorOptions.map((d) => ({ value: d.id, label: localized(d, locale) }))}
                    value={doctorId || undefined}
                    onChange={(v) => {
                      setDoctorId(v ?? "");
                      const picked = v ? comboDoctorOptions.find((d) => d.id === v) : undefined;
                      // Prefill (not lock) from the doctor's own defaults —
                      // they can still be scheduled under a different
                      // specialty/percentage type if this slot needs it.
                      setSpecialtyId(picked?.specialityId ?? "");
                      setPercentageTypeId(picked?.percentageTypeId ?? "");
                      setDoctorName(picked ? localized(picked, locale) : "");
                    }}
                    onSearch={setDoctorSearch}
                    loading={doctorsLoading}
                  />
                </div>
                <button type="button" className="btn" onClick={() => setShowAddDoctor(true)} style={{ flexShrink: 0, padding: "0 10px" }}>+</button>
              </div>
            )}
          </Field>

          <Field label={t("sched.specialty")} required={!isEdit}>
            {isEdit ? (
              <Input value={schedule ? localized({ name: schedule.specialtyName, nameAr: schedule.specialtyNameAr }, locale) : ""} disabled />
            ) : (
              <Select value={specialtyId} onChange={(e) => setSpecialtyId(e.target.value)} disabled={!doctorId}>
                <option value="">—</option>
                {(specialtyOptions ?? []).map((s) => <option key={s.id} value={s.id}>{localized(s, locale)}</option>)}
              </Select>
            )}
          </Field>

          <Field label={t("sched.hold")}>
            <Input type="number" min={0} value={holdQuantity} onChange={(e) => setHoldQuantity(e.target.value)} />
          </Field>

          <Field label={t("sched.capacity")} required>
            <Input type="number" min={0} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </Field>

          <Field label={t("sched.examPrice")} required>
            <Input type="number" min={0} step="0.01" value={examinationPrice} onChange={(e) => setExaminationPrice(e.target.value)} />
          </Field>

          <Field label={t("sched.consultPrice")} required>
            <Input type="number" min={0} step="0.01" value={consultationPrice} onChange={(e) => setConsultationPrice(e.target.value)} />
          </Field>

          <Field label={t("sched.fromTime")}>
            <TimePicker value={intervalFrom} onChange={(e) => setIntervalFrom(e.target.value)} />
          </Field>

          <Field label={t("sched.toTime")}>
            <TimePicker value={intervalTo} onChange={(e) => setIntervalTo(e.target.value)} />
          </Field>
        </div>
      </form>

      {showAddDoctor && (
        <AddDoctorDialog
          onClose={() => setShowAddDoctor(false)}
          onCreated={(d) => { setDoctorId(d.id); setDoctorName(d.name); setSpecialtyId(d.specialityId ?? ""); setPercentageTypeId(d.percentageTypeId ?? ""); }}
        />
      )}
      {showMoveDoctor && schedule && (
        <MoveDoctorScheduleDialog schedule={schedule} onClose={() => setShowMoveDoctor(false)} />
      )}
      {showMoveReservations && schedule && (
        <MoveReservationDialog schedule={schedule} onClose={() => setShowMoveReservations(false)} />
      )}
    </Dialog>
  );
}
