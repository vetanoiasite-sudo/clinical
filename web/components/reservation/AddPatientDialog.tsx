"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import { Field, Input, Select } from "@/components/ui/Field";
import DatePicker from "@/components/ui/DatePicker";
import { useLocale } from "@/contexts/LocaleContext";
import { addPatient } from "@/lib/services/patients";
import { getNationalities } from "@/lib/services/nationalities";
import { qk } from "@/lib/query/keys";

/** Register New Patient — matches PatientRegistrationEN/AR.dc.html, fields
 *  confirmed against the real `addClientPatientInfo` body (docs/
 *  DEEP_DIVE_BUSINESS_LOGIC.md, lib/services/patients.ts). Opened from the
 *  Add Reservation dialog's "+ Add New Patient" link, same as the real
 *  app's `AddClientPatientInfo` dialog opened inline from `AddReservation`. */
export default function AddPatientDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (patient: { id: string; name: string }) => void }) {
  const { t } = useLocale();
  const qc = useQueryClient();

  const [clientName, setClientName] = useState("");
  const [mobile, setMobile] = useState("");
  const [identityNumber, setIdentityNumber] = useState("");
  const [email, setEmail] = useState("");
  const [nationalityId, setNationalityId] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [error, setError] = useState("");

  const { data: nationalities } = useQuery({ queryKey: qk.catalog.nationalities, queryFn: getNationalities, staleTime: 5 * 60_000 });

  const mutation = useMutation({
    mutationFn: () => addPatient({
      clientName: clientName.trim(), mobile: mobile.trim(), identityNumber: identityNumber.trim() || undefined,
      email: email.trim() || undefined, nationalityId: nationalityId || undefined, birthDate: birthDate || undefined, gender,
    }),
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: qk.patients.all });
      onCreated({ id, name: clientName.trim() });
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !mobile.trim()) {
      setError(t("common.completeFields"));
      return;
    }
    setError("");
    mutation.mutate();
  };

  return (
    <Dialog
      title={t("patient.title")}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <span className="spinner" /> : t("patient.addButton")}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="col" style={{ gap: "var(--space-4)" }}>
        {error && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>{error}</div>}

        <Field label={t("patient.clientName")} required>
          <Input value={clientName} onChange={(e) => setClientName(e.target.value)} autoFocus />
        </Field>

        <div className="row" style={{ gap: "var(--space-3)" }}>
          <Field label={t("common.mobile")} required style={{ flex: 1 }}>
            <Input value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </Field>
          <Field label={t("patient.identity")} style={{ flex: 1 }}>
            <Input value={identityNumber} onChange={(e) => setIdentityNumber(e.target.value)} />
          </Field>
        </div>

        <Field label={t("common.email")}>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>

        <div className="row" style={{ gap: "var(--space-3)" }}>
          <Field label={t("patient.nationality")} style={{ flex: 1 }}>
            <Select value={nationalityId} onChange={(e) => setNationalityId(e.target.value)}>
              <option value="">—</option>
              {(nationalities ?? []).map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </Select>
          </Field>
          <Field label={t("patient.birthday")} style={{ flex: 1 }}>
            <DatePicker value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </Field>
        </div>

        <Field label={t("patient.gender")}>
          <div className="row" style={{ gap: "var(--space-2)" }}>
            <button type="button" className={`btn-pill${gender === "male" ? " btn-pill-brand" : ""}`} onClick={() => setGender("male")}>{t("patient.male")}</button>
            <button type="button" className={`btn-pill${gender === "female" ? " btn-pill-brand" : ""}`} onClick={() => setGender("female")}>{t("patient.female")}</button>
          </div>
        </Field>
      </form>
    </Dialog>
  );
}
