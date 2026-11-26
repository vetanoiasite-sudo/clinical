"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getPatientList, deletePatient, type PatientRecord } from "@/lib/services/patients";
import AddPatientDialog from "@/components/reservation/AddPatientDialog";
import EditPatientDialog from "@/components/reservation/EditPatientDialog";
import PatientHistoryDialog from "@/components/reservation/PatientHistoryDialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

/** Patients — list/search/edit/delete for registered patient records.
 *  This project's own addition: the real app only ever touches a patient
 *  once, inline, mid-booking (AddClientPatientInfo) — there is no
 *  confirmed real-app list/edit screen to match here, so this is built
 *  fresh to close that gap, reusing the same dialog pattern as every other
 *  management screen (Rooms, Treasury). */
export default function PatientsPage() {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<PatientRecord | undefined>(undefined);
  const [deleting, setDeleting] = useState<PatientRecord | undefined>(undefined);
  const [history, setHistory] = useState<PatientRecord | undefined>(undefined);

  const { data: patients, isLoading, error } = useQuery({
    queryKey: qk.patients.list(search || undefined),
    queryFn: () => getPatientList(search || undefined),
  });
  useErrorToast(error);

  const deleteMutation = useMutation({
    mutationFn: (p: PatientRecord) => deletePatient(p.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.patients.all }),
    onError: (err) => toast(err instanceof Error ? err.message : t("empty.generic"), "error"),
  });

  const headers = [t("patient.clientName"), t("common.mobile"), t("common.email"), t("patient.nationality"), ""];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("patient.listTitle")}</h1>
          <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{t("patient.listSubtitle")}</p>
        </div>
        <button className="btn-pill btn-pill-brand" onClick={() => setShowAdd(true)}>+ {t("patient.addButton")}</button>
      </div>

      <input
        type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("reservation.searchPatient")}
        style={{ boxSizing: "border-box", width: "100%", maxWidth: 320, padding: "10px 14px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 13.5, outline: "none", marginBottom: 20 }}
      />

      <div className="table-scroll" style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)" }}>
        <div style={{ minWidth: 700 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1.4fr 1fr 0.8fr", background: "#FAFBFB" }}>
            {headers.map((h, i) => (
              <div key={i} style={{ padding: "12px 16px", fontSize: 11, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>{h}</div>
            ))}
          </div>
          {isLoading && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("common.loading")}</div>}
          {!isLoading && (patients ?? []).length === 0 && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("empty.generic")}</div>}
          {(patients ?? []).map((p) => (
            <div key={p.id} style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1.4fr 1fr 0.8fr" }}>
              <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)", fontWeight: 600 }}>{p.clientName}</div>
              <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }} dir="ltr">{p.clientMobile || "—"}</div>
              <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{p.email || "—"}</div>
              <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{p.nationalityName || "—"}</div>
              <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--line)", display: "flex", gap: 6 }}>
                <button className="icon-btn" title={locale === "ar" ? "سجل الزيارات" : "Visit history"} aria-label={`${locale === "ar" ? "سجل الزيارات" : "Visit history"} ${p.clientName}`} onClick={() => setHistory(p)}>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.6h2.6M8 5v3.2l2.2 1.4" stroke="#1F5446" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                <button className="icon-btn" aria-label={`${t("action.edit")} ${p.clientName}`} onClick={() => setEditing(p)}>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M11 2.5l2.5 2.5L5 13.5H2.5V11L11 2.5z" stroke="#5B6B68" strokeWidth="1.4" strokeLinejoin="round" /></svg>
                </button>
                <button className="icon-btn" aria-label={`${t("action.delete")} ${p.clientName}`} onClick={() => setDeleting(p)}>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 4.5h10M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M12.5 4.5l-.6 8.4a1 1 0 0 1-1 .9H5.1a1 1 0 0 1-1-.9l-.6-8.4" stroke="#B23A3A" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showAdd && (
        <AddPatientDialog
          onClose={() => setShowAdd(false)}
          onCreated={() => { qc.invalidateQueries({ queryKey: qk.patients.all }); setShowAdd(false); }}
        />
      )}
      {history && <PatientHistoryDialog patient={history} onClose={() => setHistory(undefined)} />}
      {editing && <EditPatientDialog patient={editing} onClose={() => setEditing(undefined)} />}
      {deleting && (
        <ConfirmDialog
          title={t("action.delete")}
          message={`${t("patient.confirmDelete")} — ${deleting.clientName}`}
          onClose={() => setDeleting(undefined)}
          onConfirm={() => deleteMutation.mutate(deleting)}
        />
      )}
    </div>
  );
}
