"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import { Field, Input, Select } from "@/components/ui/Field";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { addRoom, editRoom } from "@/lib/services/rooms";
import { useSpecialtiesForSchedule } from "@/lib/query/useDoctorSchedule";
import { localized } from "@/lib/services/doctorSchedule";
import { qk } from "@/lib/query/keys";
import type { Room } from "@/lib/types";

/** Add/Edit Room — docs/DEEP_DIVE_ADMIN_DIALOGS.md §5. The Active checkbox
 *  only exists in edit mode in the real app (add mode has none; new rooms
 *  default active server-side) — same gating here. Specialty is this
 *  project's own addition: some rooms are equipped for a specific
 *  specialty, but most aren't, so it stays optional, never required. */
export default function RoomDialog({ room, onClose }: { room?: Room; onClose: () => void }) {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();
  const isEdit = !!room;

  const [name, setName] = useState(room?.name ?? "");
  const [active, setActive] = useState(room?.active ?? true);
  const [specialityId, setSpecialityId] = useState(room?.specialityId ?? "");
  const [error, setError] = useState("");

  const { data: specialties } = useSpecialtiesForSchedule();

  const mutation = useMutation({
    mutationFn: async () => {
      if (isEdit) await editRoom(room!.id, name.trim(), active, specialityId || undefined);
      else await addRoom(name.trim(), specialityId || undefined);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.rooms.all });
      qc.invalidateQueries({ queryKey: qk.doctorSchedule.all });
      toast(isEdit ? t("action.saveChanges") : t("room.addTitle"), "success");
      onClose();
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t("common.completeFields"));
      return;
    }
    setError("");
    mutation.mutate();
  };

  return (
    <Dialog
      title={isEdit ? t("room.editTitle") : t("room.addTitle")}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <span className="spinner" /> : isEdit ? t("action.saveChanges") : t("action.add")}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="col" style={{ gap: "var(--space-4)" }}>
        {error && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>{error}</div>}

        <Field label={t("room.name")} required>
          <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>

        <Field label={t("room.specialty")}>
          <Select value={specialityId} onChange={(e) => setSpecialityId(e.target.value)}>
            <option value="">—</option>
            {(specialties ?? []).map((s) => <option key={s.id} value={s.id}>{localized(s, locale)}</option>)}
          </Select>
        </Field>

        {isEdit && (
          <label className="row" style={{ gap: "var(--space-2)", cursor: "pointer" }}>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            <span>{t("room.active")}</span>
          </label>
        )}
      </form>
    </Dialog>
  );
}
