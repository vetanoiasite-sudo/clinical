"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { useFeatures, useWorkingHours } from "@/lib/query/useSettings";
import { localized } from "@/lib/services/doctorSchedule";
import { updateFeatures, updateWorkingHours, type ClinicFeature, type WorkingHoursRow } from "@/lib/services/settings";
import { qk } from "@/lib/query/keys";
import TimePicker from "@/components/ui/TimePicker";

/** Settings — this project's own addition: clinic-wide options that differ
 *  from one clinic to another (no real-app screen for this). First (and so
 *  far only) section: working hours, PER WEEKDAY — a clinic can be closed
 *  entirely on a given day (a standing weekly holiday, Friday say) or just
 *  open different hours on different days (open later on weekends). The
 *  schedule grids (/doctor-schedule, /clinic-reservation) default their
 *  time window to whichever day is being viewed. */
export default function SettingsPage() {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data, isLoading, error } = useWorkingHours();
  useErrorToast(error);

  const [rows, setRows] = useState<WorkingHoursRow[]>([]);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (data) setRows(data);
  }, [data]);

  const mutation = useMutation({
    mutationFn: () => updateWorkingHours(rows),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.settings.workingHours });
      toast(t("action.saveChanges"), "success");
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const setRow = (weekDayId: string, patch: Partial<WorkingHoursRow>) => {
    setRows((prev) => prev.map((r) => (r.weekDayId === weekDayId ? { ...r, ...patch } : r)));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = rows.find((r) => r.isWorkingDay && r.openingTime >= r.closingTime);
    if (bad) {
      setFormError(t("settings.hoursOrderError"));
      return;
    }
    setFormError("");
    mutation.mutate();
  };

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("settings.title")}</h1>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{t("settings.subtitle")}</p>
      </div>

      {isLoading ? (
        <p style={{ color: "var(--ink-soft)" }}>{t("common.loading")}</p>
      ) : (
        <form onSubmit={submit} style={{ maxWidth: 640, border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)", padding: 20 }}>
          <h2 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{t("settings.workingHours")}</h2>
          <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "var(--ink-soft)" }}>{t("settings.workingHoursHint")}</p>

          {formError && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)", marginBottom: 16 }}>{formError}</div>}

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {rows.map((r) => (
              <div
                key={r.weekDayId}
                className="row"
                style={{ gap: "var(--space-3)", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--line)" }}
              >
                <div style={{ width: 110, fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>{localized({ name: r.weekDayName, nameAr: r.weekDayNameAr }, locale)}</div>

                <label className="row" style={{ gap: "var(--space-2)", cursor: "pointer", width: 110 }}>
                  <input type="checkbox" checked={r.isWorkingDay} onChange={(e) => setRow(r.weekDayId, { isWorkingDay: e.target.checked })} />
                  <span style={{ fontSize: 13, color: "var(--ink-soft)" }}>{r.isWorkingDay ? t("settings.workingDay") : t("settings.closedDay")}</span>
                </label>

                <TimePicker
                  value={r.openingTime}
                  onChange={(e) => setRow(r.weekDayId, { openingTime: e.target.value })}
                  disabled={!r.isWorkingDay}
                  aria-label={t("settings.opens")}
                />
                <TimePicker
                  value={r.closingTime}
                  onChange={(e) => setRow(r.weekDayId, { closingTime: e.target.value })}
                  disabled={!r.isWorkingDay}
                  aria-label={t("settings.closes")}
                />
              </div>
            ))}
          </div>

          <button className="btn btn-brand" type="submit" disabled={mutation.isPending} style={{ marginTop: 16 }}>
            {mutation.isPending ? <span className="spinner" /> : t("action.saveChanges")}
          </button>
        </form>
      )}

      <div style={{ marginTop: 22 }}>
        <FeaturesCard />
      </div>
    </div>
  );
}

/** A clinic without an operating room or a pharmacy shouldn't have to deal
 *  with one — this is its own card/mutation since it's an unrelated
 *  setting from working hours, saved independently. */
function FeaturesCard() {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data, isLoading, error } = useFeatures();
  useErrorToast(error);

  const [rows, setRows] = useState<ClinicFeature[]>([]);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (data) setRows(data);
  }, [data]);

  const mutation = useMutation({
    mutationFn: () => updateFeatures(rows),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.settings.features });
      toast(t("action.saveChanges"), "success");
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : t("empty.generic")),
  });

  const toggle = (featureKey: string, isEnabled: boolean) => {
    setRows((prev) => prev.map((r) => (r.featureKey === featureKey ? { ...r, isEnabled } : r)));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    mutation.mutate();
  };

  if (isLoading) return <p style={{ color: "var(--ink-soft)" }}>{t("common.loading")}</p>;

  return (
    <form onSubmit={submit} style={{ maxWidth: 640, border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)", padding: 20 }}>
      <h2 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: "var(--ink)" }}>{t("settings.features")}</h2>
      <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "var(--ink-soft)" }}>{t("settings.featuresHint")}</p>

      {formError && <div className="banner-pending" style={{ background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)", marginBottom: 16 }}>{formError}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
        {rows.map((r) => (
          <label key={r.featureKey} className="row" style={{ gap: "var(--space-2)", cursor: "pointer" }}>
            <input type="checkbox" checked={r.isEnabled} onChange={(e) => toggle(r.featureKey, e.target.checked)} />
            <span style={{ fontSize: 14, color: "var(--ink)" }}>{localized({ name: r.name, nameAr: r.nameAr }, locale)}</span>
          </label>
        ))}
      </div>

      <button className="btn btn-brand" type="submit" disabled={mutation.isPending} style={{ marginTop: 16 }}>
        {mutation.isPending ? <span className="spinner" /> : t("action.saveChanges")}
      </button>
    </form>
  );
}
