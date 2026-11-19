"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import { Field, Input, Select } from "@/components/ui/Field";
import DatePicker from "@/components/ui/DatePicker";
import { useLocale } from "@/contexts/LocaleContext";
import { updatePatient, type PatientRecord } from "@/lib/services/patients";
import { getNationalities } from "@/lib/services/nationalities";
import { qk } from "@/lib/query/keys";

/** Edit Patient — same fields as AddPatientDialog, prefilled from an
 *  existing record and posting to UpdatePatientInfo instead. Opened from
 *  the Patients management page's per-row Edit action. */
export default function EditPatientDialog({ patient, onClose }: { patient: PatientRecord; onClose: () => void }) {
  const { t } = useLocale();
  const qc = useQueryClient();

  const [clientName, setClientName] = useState(patient.clientName);
  const [mobile, setMobile] = useState(patient.clientMobile);
  const [identityNumber, setIdentityNumber] = useState(patient.identityNumber);
  const [email, setEmail] = useState(patient.email);
  const [nationalityId, setNationalityId] = useState(patient.nationalityId);
  const [birthDate, setBirthDate] = useState(patient.birthDate);
  const [gender, setGender] = useState<"male" | "female">(patient.gender === "F" ? "female" : "male");
  const [error, setError] = useState("");

  const { data: nationalities } = useQuery({ queryKey: qk.catalog.nationalities, queryFn: getNationalities, staleTime: 5 * 60_000 });

  const mutation = useMutation({
    mutationFn: () => updatePatient({
      id: patient.id, clientName: clientName.trim(), mobile: mobile.trim(), identityNumber: identityNumber.trim() || undefined,
      email: email.trim() || undefined, nationalityId: nationalityId || undefined, birthDate: birthDate || undefined, gender,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.patients.all });
      onClose();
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
      title={t("patient.editTitle")}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <span className="spinner" /> : t("patient.saveButton")}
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
