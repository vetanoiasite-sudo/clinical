"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getRooms, editRoom } from "@/lib/services/rooms";
import { localized } from "@/lib/services/doctorSchedule";
import RoomDialog from "@/components/doctorSchedule/RoomDialog";
import type { Room } from "@/lib/types";

const PALETTE = [
  { bg: "#EAF6C9", ink: "#45600F" },
  { bg: "#FBEFD9", ink: "#8A5A14" },
  { bg: "#FBE4E1", ink: "#9A3F33" },
  { bg: "#E3E8EC", ink: "#3C4F62" },
];

/** Rooms — matches RoomsEN.dc.html exactly: a hairline-bordered list, each
 *  row with an initial avatar, an instant active/inactive toggle switch, and
 *  an edit button opening the full Add/Edit Room dialog. */
export default function RoomsPage() {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<{ open: boolean; room?: Room }>({ open: false });

  const { data: rooms, isLoading, error } = useQuery({
    queryKey: qk.rooms.list({ currentPage: 1, numberOfItemsPerPage: 100 }),
    queryFn: () => getRooms({ currentPage: 1, numberOfItemsPerPage: 100 }),
  });
  useErrorToast(error);

  const toggleMutation = useMutation({
    mutationFn: (room: Room) => editRoom(room.id, room.name, !room.active, room.specialityId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.rooms.all });
      qc.invalidateQueries({ queryKey: qk.doctorSchedule.all });
    },
    onError: (err) => toast(err instanceof Error ? err.message : t("empty.generic"), "error"),
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 22 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("room.title")}</h1>
          <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{t("room.subtitle")}</p>
        </div>
        <button className="btn-pill btn-pill-brand" onClick={() => setEditing({ open: true })}>+ {t("room.addTitle")}</button>
      </div>

      {isLoading && <p style={{ color: "var(--ink-soft)" }}>{t("common.loading")}</p>}

      {!isLoading && (
        <div className="room-list">
          {(rooms ?? []).length === 0 && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("empty.rooms")}</div>}
          {(rooms ?? []).map((room, i) => {
            const c = PALETTE[i % PALETTE.length];
            return (
              <div key={room.id} className="room-row">
                <span className="room-avatar" style={{ background: c.bg, color: c.ink }}>{i + 1}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>{room.name}</div>
                  <div style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>
                    {room.active ? t("status.active") : t("status.inactive")}
                    {room.specialityName ? ` · ${localized({ name: room.specialityName, nameAr: room.specialityNameAr }, locale)}` : ""}
                  </div>
                </div>
                <button
                  className="room-switch"
                  style={{ background: room.active ? "var(--primary)" : "#DADFDE" }}
                  aria-label={room.active ? `${t("action.deactivate")} ${room.name}` : `${t("action.activate")} ${room.name}`}
                  onClick={() => toggleMutation.mutate(room)}
                  disabled={toggleMutation.isPending}
                >
                  <span className="room-switch-knob" style={room.active ? { insetInlineEnd: 3 } : { insetInlineStart: 3 }} />
                </button>
                <button className="room-edit-btn" aria-label={`${t("action.edit")} ${room.name}`} onClick={() => setEditing({ open: true, room })}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11 2.5l2.5 2.5L5 13.5H2.5V11L11 2.5z" stroke="#5B6B68" strokeWidth="1.4" strokeLinejoin="round" /></svg>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {editing.open && <RoomDialog room={editing.room} onClose={() => setEditing({ open: false })} />}
    </div>
  );
}
