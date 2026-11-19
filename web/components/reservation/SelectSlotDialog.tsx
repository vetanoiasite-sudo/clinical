"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getReservedSerials } from "@/lib/services/reservations";
import { localized } from "@/lib/services/doctorSchedule";

export interface SlotContext {
  doctorId: string; doctorScheduleId: string; doctorName: string; roomName: string;
  specialtyName: string; specialtyNameAr?: string; day: string; capacity: number; holdQuantity: number;
}

/** Select a Time Slot — matches SelectSlotEN.dc.html. The real app
 *  (`add_reservation.dart`'s submit handler + `getNewSerialToReservation`
 *  in clinical_provider.dart) always auto-assigns the lowest free serial
 *  rather than letting the user pick one from a grid — but the canvas
 *  already designed this as its own picker screen, and the write endpoint
 *  accepts any serial int without restriction, so this makes picking an
 *  explicit, visible step instead of a silent auto-assign: a deliberate
 *  product choice on top of the real algorithm, not a replication of it.
 *  The lowest free serial is still pre-selected by default. `holdQuantity`
 *  lowest serials are held back (matching `getNewSerialToReservation`
 *  seeding `0..holdQuantity` into the reserved set), and any serial coming
 *  back from `GetListOfSerialReserved` is shown booked. */
export default function SelectSlotDialog({ ctx, onClose, onContinue }: { ctx: SlotContext; onClose: () => void; onContinue: (serial: number) => void }) {
  const { t, locale } = useLocale();

  const { data: reserved, isLoading, error } = useQuery({
    queryKey: qk.reservations.serials({ doctorId: ctx.doctorId, doctorScheduleId: ctx.doctorScheduleId, dayDate: ctx.day }),
    queryFn: () => getReservedSerials({ doctorId: ctx.doctorId, doctorScheduleId: ctx.doctorScheduleId, dayDate: ctx.day }),
  });
  useErrorToast(error);

  const takenSet = useMemo(() => new Set(reserved ?? []), [reserved]);
  const baseTotal = Math.max(ctx.capacity, ...(reserved ?? []), ctx.holdQuantity, 1);
  // Bug fixed here: when every cell up to baseTotal is booked/held, the
  // lowest free serial sits one past the rendered grid — it was still being
  // auto-selected and submitted on Continue, even though the user never saw
  // or clicked it (every visible cell showed "booked"). Grow the grid by one
  // more cell whenever that happens, so the serial that's about to be
  // booked is always the one actually shown and clickable.
  const firstFreeBeyondBase = !Array.from({ length: baseTotal }, (_, i) => i + 1)
    .some((n) => !(takenSet.has(n) || n <= ctx.holdQuantity));
  const total = firstFreeBeyondBase ? baseTotal + 1 : baseTotal;
  const serials = useMemo(() => {
    const list: { n: number; booked: boolean }[] = [];
    for (let n = 1; n <= total; n++) list.push({ n, booked: takenSet.has(n) || n <= ctx.holdQuantity });
    return list;
  }, [total, takenSet, ctx.holdQuantity]);

  const firstFree = serials.find((s) => !s.booked)?.n ?? total + 1;
  const [selected, setSelected] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (!isLoading) setSelected(firstFree);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, firstFree]);

  return (
    <Dialog
      title={t("slot.title")}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" disabled={!selected} onClick={() => selected && onContinue(selected)} type="button">{t("slot.continue")}</button>
        </>
      }
    >
      <p style={{ margin: "0 0 14px", fontSize: 13.5, color: "var(--ink-soft)" }}>
        {ctx.roomName ? `${ctx.roomName} — ` : ""}{localized({ name: ctx.specialtyName, nameAr: ctx.specialtyNameAr }, locale)} · {ctx.doctorName} · {ctx.day}
      </p>
      {isLoading ? (
        <p style={{ color: "var(--ink-soft)" }}>{t("common.loading")}</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {serials.map((s) => (
            <button
              key={s.n} type="button" disabled={s.booked}
              aria-label={s.booked ? `${locale === "ar" ? "محجوز" : "Booked"} ${s.n}` : `${s.n}`}
              onClick={() => setSelected(s.n)}
              style={{
                width: 48, height: 48, borderRadius: 12, fontSize: 15, fontWeight: 600,
                display: "flex", alignItems: "center", justifyContent: "center", cursor: s.booked ? "not-allowed" : "pointer",
                background: s.booked ? "#EFF1F1" : selected === s.n ? "var(--primary)" : "#FFFFFF",
                color: s.booked ? "#A3ACAB" : selected === s.n ? "#FFFFFF" : "var(--primary)",
                border: s.booked ? "none" : selected === s.n ? "none" : "1.5px solid var(--primary)",
              }}
            >
              {s.n}
            </button>
          ))}
        </div>
      )}
    </Dialog>
  );
}
