"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import Dialog from "@/components/ui/Dialog";
import Combobox from "@/components/ui/Combobox";
import { Field, Input, Select } from "@/components/ui/Field";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { qk } from "@/lib/query/keys";
import { getPatientOptions } from "@/lib/services/patients";
import { usePatientTypes, usePaymentMethods } from "@/lib/query/useDoctorSchedule";
import { addReservation, getReservations } from "@/lib/services/reservations";
import { getPosNumbers, getLastTreasury } from "@/lib/services/treasury";
import AddPatientDialog from "@/components/reservation/AddPatientDialog";
import type { SlotContext } from "@/components/reservation/SelectSlotDialog";

export interface ReservationContext extends SlotContext {
  specialtyId: string; roomId: string; serial: number; examinationPrice: number; consultationPrice: number;
}

/** New Reservation — matches AddReservationEN/AR.dc.html, extended with the
 *  fields the real `add_reservation.dart` dialog actually requires
 *  (Patient Type, Payment Method, and — for Consultation — picking the
 *  earlier Examination it follows up on). Supports Examination and
 *  Consultation only: "Addons" (the real app's third reservation type)
 *  needs a POS/inventory-items picker this project has no infrastructure
 *  for at all — out of scope here, flagged rather than half-built.
 *  Printing a receipt (the real app's PDF+thermal-printer flow) is also
 *  not applicable to a web app and is not attempted. */
export default function AddReservationDialog({ ctx, onClose, onBooked }: { ctx: ReservationContext; onClose: () => void; onBooked: () => void }) {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();

  // Bug fixed here: the real app (main_reservation.dart) refuses to book a
  // reservation at all when no daily treasury is open — this slice never
  // checked that anywhere (frontend or backend), so bookings silently went
  // through with no cash register tracking them. `res.treasuryButton` was
  // already translated for exactly this but never wired to anything.
  const { data: posList } = useQuery({ queryKey: qk.catalog.posNumbers, queryFn: getPosNumbers });
  const posId = posList?.[0]?.id;
  const { data: lastTreasury, isLoading: treasuryLoading } = useQuery({
    queryKey: qk.treasury.last(posId),
    queryFn: () => getLastTreasury(posId),
    enabled: posId !== undefined,
  });
  const treasuryOpen = !!lastTreasury && lastTreasury.isOpeningBalance && lastTreasury.closingBalance == null;

  const [type, setType] = useState<"Examination" | "Consultation">("Examination");
  const [patientId, setPatientId] = useState<string>();
  const [patientName, setPatientName] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [patientTypeId, setPatientTypeId] = useState<string>();
  const [paymentMethodId, setPaymentMethodId] = useState<string>();
  const [visaNumber, setVisaNumber] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [parentId, setParentId] = useState<string>();
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [error, setError] = useState("");

  const cost = type === "Consultation" ? ctx.consultationPrice : ctx.examinationPrice;

  const { data: patientOptions, isFetching: patientsLoading } = useQuery({
    queryKey: qk.patients.options(patientSearch || undefined),
    queryFn: () => getPatientOptions(patientSearch || undefined),
  });
  // A patient just created via "+ Add New Patient" may not be in the current
  // search results yet — keep it selectable/shown regardless.
  const comboOptions = useMemo(() => {
    const base = patientOptions ?? [];
    if (patientId && patientName && !base.some((p) => p.id === patientId)) return [{ id: patientId, name: patientName }, ...base];
    return base;
  }, [patientOptions, patientId, patientName]);
  const { data: patientTypes } = usePatientTypes();
  const { data: paymentMethods } = usePaymentMethods();

  // Consultations follow up on an earlier Examination — the real app's
  // `apiToSelectConsultation()` in add_reservation.dart.
  const { data: parentOptions, isFetching: parentsLoading } = useQuery({
    queryKey: qk.reservations.parentOptions({ doctorId: ctx.doctorId, patientId }),
    queryFn: () => getReservations({ doctorId: ctx.doctorId, patientId, reservationTypes: "Examination" }),
    enabled: type === "Consultation" && !!patientId,
  });

  const remaining = useMemo(() => {
    const paid = Number(amountPaid);
    return Number.isFinite(paid) ? paid - cost : undefined;
  }, [amountPaid, cost]);

  const mutation = useMutation({
    mutationFn: () => addReservation({
      doctorId: ctx.doctorId, serial: ctx.serial, reservationDate: ctx.day, patientId: patientId!,
      patientTypeId: patientTypeId!, doctorScheduleId: ctx.doctorScheduleId, roomId: ctx.roomId,
      paymentMethodId, cardNumber: paymentMethodId === "1" ? visaNumber : undefined,
      parentId: type === "Consultation" ? parentId : undefined, type,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.reservations.all });
      qc.invalidateQueries({ queryKey: qk.doctorSchedule.all });
      toast(t("reservation.success"), "success");
      onBooked();
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!treasuryLoading && !treasuryOpen) {
      setError(t("reservation.treasuryClosed"));
      return;
    }
    if (!patientId || !patientTypeId || !paymentMethodId) {
      setError(t("common.completeFields"));
      return;
    }
    if (paymentMethodId === "1" && !visaNumber.trim()) {
      setError(t("common.completeFields"));
      return;
    }
    if (paymentMethodId === "2" && (!amountPaid.trim() || (remaining ?? -1) < 0)) {
      setError(t("common.completeFields"));
      return;
    }
    if (type === "Consultation" && !parentId) {
      setError(t("reservation.noParentFound"));
      return;
    }
    setError("");
    mutation.mutate();
  };

  const chip = (active: boolean): React.CSSProperties => ({
    padding: "9px 18px", borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: "pointer",
    background: active ? "var(--primary)" : "#FFFFFF", color: active ? "#FFFFFF" : "var(--ink)",
    border: active ? "none" : "1px solid var(--line)",
  });

  return (
    <>
      <Dialog
        title={t("reservation.newTitle")}
        onClose={onClose}
        footer={
          <>
            <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
            <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending || (!treasuryLoading && !treasuryOpen)} type="submit">
              {mutation.isPending ? <span className="spinner" /> : t("reservation.confirmBooking")}
            </button>
          </>
        }
      >
        <form onSubmit={submit} className="col" style={{ gap: "var(--space-4)" }}>
          {!treasuryLoading && !treasuryOpen && (
            <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <span>{t("reservation.treasuryClosed")}</span>
              <button type="button" className="btn" onClick={() => navigate(`/${locale}/treasury`)}>{t("res.treasuryButton")}</button>
            </div>
          )}
          {error && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>{error}</div>}

          <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-soft)" }}>
            {ctx.roomName ? `${ctx.roomName} · ` : ""}{locale === "ar" ? "تذكرة رقم" : "Serial #"} {ctx.serial} · {ctx.day} · {ctx.doctorName}
          </p>

          <Field label={t("reservation.patient")} required>
            <div className="row" style={{ gap: "var(--space-2)" }}>
              <div style={{ flex: 1 }}>
                <Combobox
                  options={comboOptions.map((p) => ({ value: p.id, label: p.name }))}
                  value={patientId}
                  onChange={(v) => {
                    setPatientId(v);
                    setParentId(undefined);
                    setPatientName(v ? comboOptions.find((p) => p.id === v)?.name ?? "" : "");
                  }}
                  onSearch={setPatientSearch}
                  loading={patientsLoading}
                  placeholder={t("reservation.searchPatient")}
                />
              </div>
              <button type="button" className="btn" onClick={() => setShowAddPatient(true)} style={{ whiteSpace: "nowrap" }}>
                {t("reservation.addNewPatient")}
              </button>
            </div>
          </Field>

          <Field label={t("reservation.patientType")} required>
            <Select value={patientTypeId ?? ""} onChange={(e) => setPatientTypeId(e.target.value || undefined)}>
              <option value="">{t("reservation.selectPatientType")}</option>
              {(patientTypes ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ fontSize: 13, color: "var(--ink-soft)" }}>{t("reservation.type")}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" style={chip(type === "Examination")} onClick={() => { setType("Examination"); setParentId(undefined); }}>{t("reservation.typeExam")}</button>
              <button type="button" style={chip(type === "Consultation")} onClick={() => setType("Consultation")}>{t("reservation.typeConsult")}</button>
            </div>
          </div>

          {type === "Consultation" && (
            <Field label={t("reservation.selectParent")} required>
              {!patientId ? (
                <p style={{ margin: 0, fontSize: 13, color: "var(--ink-soft)" }}>{t("reservation.patient")}</p>
              ) : parentsLoading ? (
                <p style={{ margin: 0, fontSize: 13, color: "var(--ink-soft)" }}>{t("common.loading")}</p>
              ) : (parentOptions ?? []).length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "var(--red-700)" }}>{t("reservation.noParentFound")}</p>
              ) : (
                <Select value={parentId ?? ""} onChange={(e) => setParentId(e.target.value || undefined)}>
                  <option value="">—</option>
                  {(parentOptions ?? []).map((r) => <option key={r.id} value={r.id}>{`#${r.serial} · ${r.reservationDate}`}</option>)}
                </Select>
              )}
            </Field>
          )}

          <div className="row" style={{ gap: "var(--space-3)" }}>
            <Field label={t("reservation.paymentMethod")} required style={{ flex: 1 }}>
              <Select value={paymentMethodId ?? ""} onChange={(e) => { setPaymentMethodId(e.target.value || undefined); setVisaNumber(""); setAmountPaid(""); }}>
                <option value="">{t("reservation.selectPaymentMethod")}</option>
                {(paymentMethods ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            {paymentMethodId === "1" && (
              <Field label={t("reservation.visaNumber")} required style={{ flex: 1 }}>
                <Input value={visaNumber} onChange={(e) => setVisaNumber(e.target.value)} />
              </Field>
            )}
            {paymentMethodId === "2" && (
              <Field label={t("reservation.amountPaid")} required style={{ flex: 1 }}>
                <Input type="number" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
              </Field>
            )}
          </div>
          {paymentMethodId === "2" && amountPaid.trim() !== "" && remaining !== undefined && (
            <p style={{ margin: 0, fontSize: 13, color: remaining >= 0 ? "var(--ink-soft)" : "var(--red-700)" }}>
              {t("reservation.remaining")}: {remaining}
            </p>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8, borderTop: "1px solid var(--line)" }}>
            <span style={{ fontSize: 14, color: "var(--ink-soft)" }}>{t("reservation.total")}</span>
            <span style={{ fontSize: 17, fontWeight: 700, color: "var(--primary)" }}>{cost} {t("common.currency")}</span>
          </div>
        </form>
      </Dialog>

      {showAddPatient && (
        <AddPatientDialog
          onClose={() => setShowAddPatient(false)}
          onCreated={(p) => { setPatientId(p.id); setPatientName(p.name); setShowAddPatient(false); }}
        />
      )}
    </>
  );
}
