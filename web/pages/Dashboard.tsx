"use client";

import { useMemo } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useFeatures } from "@/lib/query/useSettings";

/* The exact 18 department cards from ClinicsDashboardEN.dc.html (icons,
 * colors and copy reproduced as-is). This hub mostly points at OTHER Garas
 * ERP modules that were never in this project's scope (Pharmacy, Emergency,
 * HR, Stores, …) — only "Outpatient Clinics" conceptually represents this
 * app. None of the 18 are wired to a route: wiring them to our own pages
 * would be inventing navigation the canvas never specified, so they render
 * exactly as designed — informational tiles, not fake links.
 *
 * Which of the 18 actually show here is per-clinic (/settings → "Enabled
 * Features") — not every clinic has a pharmacy or an operating room. Each
 * card's featureKey is just its titleKey without the "dash." prefix, which
 * is also the exact key SettingsService.FeatureCatalog uses. */
interface CardDef { titleKey: string; subtitleKey: string; bg: string; ink: string; icon: React.ReactNode }

const CARDS: CardDef[] = [
  { titleKey: "dash.rays", subtitleKey: "dash.raysSub", bg: "var(--spec-internal-bg)", ink: "var(--spec-internal-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="3.5" stroke="currentColor" strokeWidth="1.6" /><line x1="11" y1="2" x2="11" y2="5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="11" y1="16.5" x2="11" y2="20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="2" y1="11" x2="5.5" y2="11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="16.5" y1="11" x2="20" y2="11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> },
  { titleKey: "dash.analysisLab", subtitleKey: "dash.analysisLabSub", bg: "var(--spec-pediatrics-bg)", ink: "var(--spec-pediatrics-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M8 3h6M9 3v5l-4.5 8a1.5 1.5 0 0 0 1.3 2.3h10.4a1.5 1.5 0 0 0 1.3-2.3L13 8V3" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg> },
  { titleKey: "dash.pharmacy", subtitleKey: "dash.pharmacySub", bg: "var(--spec-dermatology-bg)", ink: "var(--spec-dermatology-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="4" y="4" width="14" height="14" rx="3" stroke="currentColor" strokeWidth="1.6" /><line x1="11" y1="7.5" x2="11" y2="14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="7.5" y1="11" x2="14.5" y2="11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> },
  { titleKey: "dash.outpatient", subtitleKey: "dash.outpatientSub", bg: "var(--spec-general-bg)", ink: "var(--spec-general-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="3" y="7" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M7 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="1.6" /></svg> },
  { titleKey: "dash.emergency", subtitleKey: "dash.emergencySub", bg: "#FBE7EA", ink: "#C23A3A",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="1.6" /><line x1="11" y1="7" x2="11" y2="15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="7" y1="11" x2="15" y2="11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> },
  { titleKey: "dash.physio", subtitleKey: "dash.physioSub", bg: "var(--spec-internal-bg)", ink: "var(--spec-internal-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M3 12l3-4 3 6 3-9 3 7 4-5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg> },
  { titleKey: "dash.accounts", subtitleKey: "dash.accountsSub", bg: "var(--spec-pediatrics-bg)", ink: "var(--spec-pediatrics-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="2.5" y="6" width="17" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M2.5 9.5h13a2.5 2.5 0 0 1 2.5 2.5" stroke="currentColor" strokeWidth="1.6" /><circle cx="15.5" cy="12" r="1.3" fill="currentColor" /></svg> },
  { titleKey: "dash.patientAffairs", subtitleKey: "dash.patientAffairsSub", bg: "var(--spec-general-bg)", ink: "var(--spec-general-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.6" /><path d="M4.5 18c0-3.3 3-5.5 6.5-5.5s6.5 2.2 6.5 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> },
  { titleKey: "dash.historyPatient", subtitleKey: "dash.historyPatientSub", bg: "var(--spec-violet-bg)", ink: "var(--spec-violet-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="1.6" /><path d="M11 6.5V11l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg> },
  { titleKey: "dash.hotelRooms", subtitleKey: "dash.hotelRoomsSub", bg: "var(--spec-general-bg)", ink: "var(--spec-general-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="3" y="10" width="16" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><path d="M3 10V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="1.6" /><circle cx="7" cy="10" r="1" fill="currentColor" /></svg> },
  { titleKey: "dash.posBazaar", subtitleKey: "dash.posBazaarSub", bg: "var(--spec-pediatrics-bg)", ink: "var(--spec-pediatrics-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="3" y="5" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" /><line x1="3" y1="9" x2="19" y2="9" stroke="currentColor" strokeWidth="1.6" /><circle cx="7" cy="13" r="1" fill="currentColor" /></svg> },
  { titleKey: "dash.operations", subtitleKey: "dash.operationsSub", bg: "var(--spec-internal-bg)", ink: "var(--spec-internal-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="3" y="7" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><rect x="12" y="7" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><line x1="6.5" y1="14" x2="6.5" y2="17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="15.5" y1="14" x2="15.5" y2="17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> },
  { titleKey: "dash.internal", subtitleKey: "dash.internalSub", bg: "var(--spec-dermatology-bg)", ink: "var(--spec-dermatology-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.6" /><path d="M4.5 18c0-3.3 3-5.5 6.5-5.5s6.5 2.2 6.5 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> },
  { titleKey: "dash.purchasing", subtitleKey: "dash.purchasingSub", bg: "var(--spec-general-bg)", ink: "var(--spec-general-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M3 5h3l1.5 10a2 2 0 0 0 2 1.6h7a2 2 0 0 0 2-1.6l1-6H7" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><circle cx="9" cy="19" r="1.2" fill="currentColor" /><circle cx="16" cy="19" r="1.2" fill="currentColor" /></svg> },
  { titleKey: "dash.stores", subtitleKey: "dash.storesSub", bg: "var(--spec-pediatrics-bg)", ink: "var(--spec-pediatrics-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M2.5 9 11 3l8.5 6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><rect x="4.5" y="9" width="13" height="9" rx="1" stroke="currentColor" strokeWidth="1.6" /></svg> },
  { titleKey: "dash.hr", subtitleKey: "dash.hrSub", bg: "var(--spec-internal-bg)", ink: "var(--spec-internal-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="8" cy="8" r="2.8" stroke="currentColor" strokeWidth="1.6" /><circle cx="15" cy="9" r="2.2" stroke="currentColor" strokeWidth="1.6" /><path d="M3 18c0-2.8 2.4-4.6 5-4.6s5 1.8 5 4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><path d="M13.5 13.6c2.1.3 3.9 1.8 3.9 4.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> },
  { titleKey: "dash.contracts", subtitleKey: "dash.contractsSub", bg: "var(--spec-violet-bg)", ink: "var(--spec-violet-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M6 14l-3-3 3-3M16 8l3 3-3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /><path d="M8 17l6-12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg> },
  { titleKey: "dash.dataAnalysis", subtitleKey: "dash.dataAnalysisSub", bg: "var(--spec-dermatology-bg)", ink: "var(--spec-dermatology-ink)",
    icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><line x1="4" y1="18" x2="4" y2="4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="4" y1="18" x2="19" y2="18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><rect x="7" y="12" width="2.5" height="6" fill="currentColor" /><rect x="11.5" y="8" width="2.5" height="10" fill="currentColor" /><rect x="16" y="5" width="2.5" height="13" fill="currentColor" /></svg> },
];

export default function DashboardPage() {
  const { t } = useLocale();
  const { data: features, isLoading } = useFeatures();

  const visibleCards = useMemo(() => {
    const enabledKeys = new Set((features ?? []).filter((f) => f.isEnabled).map((f) => f.featureKey));
    return CARDS.filter((c) => enabledKeys.has(c.titleKey.slice("dash.".length)));
  }, [features]);

  return (
    <div>
      <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("dash.title")}</h1>
      <p style={{ margin: "0 0 22px", fontSize: 14, color: "var(--ink-soft)" }}>{t("dash.subtitle")}</p>

      {isLoading && <p style={{ color: "var(--ink-soft)" }}>{t("common.loading")}</p>}

      {!isLoading && visibleCards.length === 0 && (
        <p style={{ color: "var(--ink-soft)" }}>{t("dash.noFeaturesEnabled")}</p>
      )}

      <div className="dash-grid">
        {visibleCards.map((c) => (
          <div key={c.titleKey} className="dash-card">
            <span className="dash-card-icon" style={{ background: c.bg, color: c.ink }}>{c.icon}</span>
            <div>
              <div className="dash-card-title">{t(c.titleKey)}</div>
              <div className="dash-card-subtitle">{t(c.subtitleKey)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
