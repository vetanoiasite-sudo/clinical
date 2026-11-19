"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import { Field, Input, Select } from "@/components/ui/Field";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { addDoctorUser } from "@/lib/services/doctors";
import { useSpecialtiesForSchedule, usePercentageTypes } from "@/lib/query/useDoctorSchedule";
import { localized } from "@/lib/services/doctorSchedule";
import { qk } from "@/lib/query/keys";

/** Add Doctor — matches AddDoctorEN/AR.dc.html. Fields confirmed against
 *  the real `AddDoctorDialog` (add_doctor_dialog.dart) — First/Last name
 *  required in both languages, Middle name optional, Mobile required,
 *  Email/Password auto-generate server-side if left blank (same reading
 *  already documented in lib/services/doctors.ts — not replicating the
 *  real app's own placeholder-string generation, which isn't a real
 *  business rule worth porting). Real mobile body is `"+20 <digits>"` —
 *  matched here with a fixed "+20" prefix, same as the canvas design. */
export default function AddDoctorDialog({ onClose, onCreated }: {
  onClose: () => void;
  onCreated?: (doctor: { id: string; name: string; specialityId?: string; percentageTypeId?: string }) => void;
}) {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [firstNameAr, setFirstNameAr] = useState("");
  const [middleNameAr, setMiddleNameAr] = useState("");
  const [lastNameAr, setLastNameAr] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [specialityId, setSpecialityId] = useState("");
  const [percentageTypeId, setPercentageTypeId] = useState("");
  const [error, setError] = useState("");

  const { data: specialties } = useSpecialtiesForSchedule();
  const { data: percentageTypes } = usePercentageTypes();

  const mutation = useMutation({
    mutationFn: () => addDoctorUser({
      firstName: firstName.trim(), lastNameAr: lastNameAr.trim(),
      middleName: middleName.trim() || undefined, middleNameAr: middleNameAr.trim() || undefined,
      lastName: lastName.trim(), firstNameAr: firstNameAr.trim(),
      mobile: `+20 ${mobile.trim()}`, email: email.trim() || undefined, password: password.trim() || undefined,
      specialityId: specialityId || undefined, percentageTypeId: percentageTypeId || undefined,
    }),
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: qk.doctors.all });
      toast(t("doctor.addTitle"), "success");
      // Doctors here only ever have Arabic names — show that, not an
      // "English / Arabic" concatenation; the dropdown language follows
      // the current UI locale like everything else.
      const en = `${firstName.trim()} ${lastName.trim()}`;
      const ar = `${firstNameAr.trim()} ${lastNameAr.trim()}`;
      onCreated?.({ id, name: locale === "ar" ? (ar || en) : en, specialityId: specialityId || undefined, percentageTypeId: percentageTypeId || undefined });
      onClose();
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !firstNameAr.trim() || !lastName.trim() || !lastNameAr.trim() || !mobile.trim()) {
      setError(t("common.completeFields"));
      return;
    }
    setError("");
    mutation.mutate();
  };

  return (
    <Dialog
      title={t("doctor.addTitle")}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <span className="spinner" /> : t("doctor.addTitle")}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="col" style={{ gap: "var(--space-4)" }}>
        {error && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>{error}</div>}
        <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-soft)" }}>{t("doctor.autoGenHint")}</p>

        <div className="col" style={{ gap: "var(--space-2)" }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--primary)", textTransform: "uppercase" }}>{t("doctor.englishName")}</span>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <Field label={t("doctor.firstName")} required style={{ flex: 1 }}>
              <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} autoFocus />
            </Field>
            <Field label={t("doctor.middleName")} style={{ flex: 1 }}>
              <Input value={middleName} onChange={(e) => setMiddleName(e.target.value)} />
            </Field>
            <Field label={t("doctor.lastName")} required style={{ flex: 1 }}>
              <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </Field>
          </div>
        </div>

        <div className="col" style={{ gap: "var(--space-2)" }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--primary)", textTransform: "uppercase" }}>{t("doctor.arabicName")}</span>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <Field label={`${t("doctor.firstName")} (AR)`} required style={{ flex: 1 }}>
              <Input dir="rtl" value={firstNameAr} onChange={(e) => setFirstNameAr(e.target.value)} />
            </Field>
            <Field label={`${t("doctor.middleName")} (AR)`} style={{ flex: 1 }}>
              <Input dir="rtl" value={middleNameAr} onChange={(e) => setMiddleNameAr(e.target.value)} />
            </Field>
            <Field label={`${t("doctor.lastName")} (AR)`} required style={{ flex: 1 }}>
              <Input dir="rtl" value={lastNameAr} onChange={(e) => setLastNameAr(e.target.value)} />
            </Field>
          </div>
        </div>

        <div className="row" style={{ gap: "var(--space-3)" }}>
          <Field label={t("common.mobile")} required style={{ flex: 1 }}>
            <div className="row" style={{ gap: 6 }}>
              <span style={{ flexShrink: 0, padding: "0 10px", display: "flex", alignItems: "center", borderRadius: 10, border: "1.5px solid var(--border-base)", color: "var(--text-soft)", fontSize: 13 }}>+20</span>
              <Input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="10xxxxxxxx" style={{ flex: 1 }} />
            </div>
          </Field>
          <Field label={t("common.email")} style={{ flex: 1 }}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
        </div>

        <div className="row" style={{ gap: "var(--space-3)" }}>
          <Field label={t("sched.specialty")} style={{ flex: 1 }}>
            <Select value={specialityId} onChange={(e) => setSpecialityId(e.target.value)}>
              <option value="">—</option>
              {(specialties ?? []).map((s) => <option key={s.id} value={s.id}>{localized(s, locale)}</option>)}
            </Select>
          </Field>
          <Field label={t("sched.percentageType")} style={{ flex: 1 }}>
            <Select value={percentageTypeId} onChange={(e) => setPercentageTypeId(e.target.value)}>
              <option value="">—</option>
              {(percentageTypes ?? []).map((p) => <option key={p.id} value={p.id}>{localized(p, locale)}</option>)}
            </Select>
          </Field>
        </div>

        <Field label={t("login.password")}>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
