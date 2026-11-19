"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Dialog from "@/components/ui/Dialog";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { addSpecialty } from "@/lib/services/specialties";
import { qk } from "@/lib/query/keys";

/** Add Specialty — matches AddSpecialtyEN/AR.dc.html. Name is bilingual
 *  (EN + AR), like the doctor name fields, so the specialty's own display
 *  name follows the UI locale everywhere it's shown (dropdowns, pills). */
export default function AddSpecialtyDialog({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => addSpecialty(name.trim(), nameAr.trim(), description.trim() || undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.specialties.all });
      toast(t("specialty.addTitle"), "success");
      onClose();
    },
    onError: (err) => setError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !nameAr.trim()) {
      setError(t("common.completeFields"));
      return;
    }
    setError("");
    mutation.mutate();
  };

  return (
    <Dialog
      title={t("specialty.addTitle")}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose} type="button">{t("action.cancel")}</button>
          <button className="btn btn-brand" onClick={submit} disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <span className="spinner" /> : t("specialty.addTitle")}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="col" style={{ gap: "var(--space-4)" }}>
        {error && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>{error}</div>}

        <div className="row" style={{ gap: "var(--space-3)" }}>
          <Field label={t("specialty.name")} required style={{ flex: 1 }}>
            <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </Field>
          <Field label={`${t("specialty.name")} (AR)`} required style={{ flex: 1 }}>
            <Input dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
          </Field>
        </div>

        <Field label={t("specialty.description")}>
          <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
