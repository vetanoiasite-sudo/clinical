"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import Combobox from "@/components/ui/Combobox";
import { Field } from "@/components/ui/Field";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { qk } from "@/lib/query/keys";
import { getDoctorOptions } from "@/lib/services/doctors";
import { moveReservationsToAnotherDoctor, localized } from "@/lib/services/doctorSchedule";
import { formatTimeRange } from "@/lib/datetime";
import type { DoctorSchedule } from "@/lib/types";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Move Today's Schedule to Another Doctor — matches
 *  MoveDoctorScheduleEN/AR.dc.html. Moves ALL of today's reservations
 *  under this schedule to a new doctor; room/time/date stay the same.
 *  The new-doctor picker is filtered to the SAME specialty — confirmed
 *  from `move_doctor_schedule.dart`'s
 *  `WorkerNameDialog(specialtyId: widget.scheduleDate.specialityId)`. */
export default function MoveDoctorScheduleDialog({ schedule, onClose }: { schedule: DoctorSchedule; onClose: () => void }) {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [newDoctorId, setNewDoctorId] = useState<string>();
  const [newDoctorName, setNewDoctorName] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const { data: doctorOptions, isFetching } = useQuery({
    queryKey: qk.doctors.options({ specialtyId: schedule.specialtyId, searchKey: search || undefined }),
    queryFn: () => getDoctorOptions(schedule.specialtyId, search || undefined),
  });
  const comboOptions = (() => {
    const base = (doctorOptions ?? []).filter((d) => d.id !== schedule.doctorId);
    if (newDoctorId && newDoctorName && !base.some((d) => d.id === newDoctorId)) return [{ id: newDoctorId, name: newDoctorName }, ...base];
    return base;
  })();

  const mutation = useMutation({
    mutationFn: () => moveReservationsToAnotherDoctor({
      scheduleId: schedule.id, oldDoctorId: schedule.doctorId, newDoctorId: newDoctorId!, from: today(), to: today(),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.doctorSchedule.all });
      toast(t("move.scheduleTitle"), "success");
      onClose();
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDoctorId) {
      setError(t("common.completeFields"));
      return;
    }
    setError("");
    mutation.mutate();
  };

  return (
    <Dialog
      title={t("move.scheduleTitle")}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <span className="spinner" /> : t("move.title")}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="col" style={{ gap: "var(--space-4)" }}>
        {error && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>{error}</div>}

        <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--primary-soft)" }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink)" }}>{schedule.doctorName}</div>
          <div style={{ fontSize: 12, color: "var(--ink-soft)" }}>
            {localized({ name: schedule.specialtyName, nameAr: schedule.specialtyNameAr }, locale)} · {schedule.roomName} · <span dir="ltr">{formatTimeRange(schedule.intervalFrom, schedule.intervalTo)}</span> · {today()}
          </div>
        </div>

        <Field label={t("move.currentDoctor")}>
          <input className="input" disabled value={schedule.doctorName} />
        </Field>

        <Field label={t("move.newDoctor")} required hint={t("move.sameSpecialtyHint")}>
          <Combobox
            options={comboOptions.map((d) => ({ value: d.id, label: d.name }))}
            value={newDoctorId}
            onChange={(v) => {
              setNewDoctorId(v);
              setNewDoctorName(v ? comboOptions.find((d) => d.id === v)?.name ?? "" : "");
            }}
            onSearch={setSearch}
            loading={isFetching}
          />
        </Field>
      </form>
    </Dialog>
  );
}
