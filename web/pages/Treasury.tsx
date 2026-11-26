"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { useErrorToast } from "@/lib/query/useErrorToast";
import { qk } from "@/lib/query/keys";
import { getPosNumbers, getLastTreasury, openTreasury, closeTreasury, getTreasuryHistory } from "@/lib/services/treasury";
import { Badge } from "@/components/ui/Badge";

/** Daily Treasury — matches TreasuryEN.dc.html: stat cards, a close-treasury
 *  flow (closing-balance input → confirm), and a history table. */
export default function TreasuryPage() {
  const { t, locale } = useLocale();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [closing, setClosing] = useState(false);
  const [closingBalance, setClosingBalance] = useState("");
  const [opening, setOpening] = useState(false);
  const [openingBalance, setOpeningBalance] = useState("");

  const { data: posList } = useQuery({ queryKey: qk.catalog.posNumbers, queryFn: getPosNumbers });
  const posId = posList?.[0]?.id;

  const { data: last, error: lastError } = useQuery({
    queryKey: qk.treasury.last(posId),
    queryFn: () => getLastTreasury(posId),
    enabled: posId !== undefined,
    // Live cash figures: always reload when the page opens or regains focus.
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  useErrorToast(lastError);

  const { data: history, isLoading: historyLoading, error: historyError } = useQuery({
    queryKey: qk.treasury.history({ posNumberId: posId, currentPage: 1, numberOfItemsPerPage: 20 }),
    queryFn: () => getTreasuryHistory({ posNumberId: posId, currentPage: 1, numberOfItemsPerPage: 20 }),
    enabled: posId !== undefined,
  });
  useErrorToast(historyError);

  const closeMutation = useMutation({
    mutationFn: () => closeTreasury(last!.id, Number(closingBalance)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.treasury.all });
      toast(t("treasury.close"), "success");
      setClosing(false);
      setClosingBalance("");
    },
    onError: (err) => toast(err instanceof Error ? err.message : t("empty.generic"), "error"),
  });

  // Bug fixed here: `openTreasury` existed in the service layer but no page
  // ever called it — there was no way to open a treasury from the app at
  // all, so this screen always showed all-zero stats and never offered the
  // Close button, since isOpen can never be true with nothing ever opened.
  const openMutation = useMutation({
    mutationFn: () => openTreasury(posId!, Number(openingBalance)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.treasury.all });
      toast(t("treasury.open"), "success");
      setOpening(false);
      setOpeningBalance("");
    },
    onError: (err) => toast(err instanceof Error ? err.message : t("empty.generic"), "error"),
  });

  const isOpen = !!last && last.isOpeningBalance && last.closingBalance == null;
  // Bug fixed here: these cards used to show `last`'s figures
  // unconditionally — `last` is simply the most recently CREATED treasury
  // record, open or closed. So right after closing one (or whenever the
  // last one on file just happens to be closed), the page kept displaying
  // that closed session's opening balance / receipts / difference as if
  // it were live, with no "open" treasury behind them at all. These are
  // the CURRENT drawer's numbers, so they only mean anything while a
  // treasury is actually open; difference specifically never applies
  // until closing (that's the whole comparison), so it shows "—" while
  // open instead of a misleading 0.
  const stats = [
    { label: t("treasury.opening"), value: `${isOpen ? last?.openingBalance ?? 0 : 0} ${t("common.currency")}` },
    { label: locale === "ar" ? "إجمالي المقبوضات" : "Total Receipts", value: `${isOpen ? last?.totalReceipts ?? 0 : 0} ${t("common.currency")}` },
    { label: t("nav.clinicReservation"), value: `${isOpen ? last?.reservationAmount ?? 0 : 0} ${t("common.currency")}` },
    { label: t("treasury.difference"), value: isOpen ? "—" : `${last?.difference ?? 0} ${t("common.currency")}` },
  ];

  const headers = [t("common.date"), locale === "ar" ? "فتحها" : "Opened By", t("treasury.opening"), t("treasury.closing"), locale === "ar" ? "المقبوضات" : "Receipts", t("treasury.difference"), locale === "ar" ? "الحالة" : "Status"];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 22 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 700, color: "var(--ink)" }}>{t("treasury.title")}</h1>
          <p style={{ margin: 0, fontSize: 14, color: "var(--ink-soft)" }}>{posList?.[0]?.name ?? t("treasury.pos")}</p>
        </div>
        {isOpen && !closing && (
          <button className="btn-pill btn-pill-brand" onClick={() => setClosing(true)}>{t("treasury.close")}</button>
        )}
        {!isOpen && !opening && posId !== undefined && (
          <button className="btn-pill btn-pill-brand" onClick={() => setOpening(true)}>{t("treasury.open")}</button>
        )}
      </div>

      {isOpen && last?.creationDate && last.creationDate.slice(0, 10) !== new Date().toLocaleDateString("en-CA") && (
        <div className="banner-pending" style={{ marginBottom: 22, background: "var(--red-50)", borderColor: "var(--red-500)", color: "var(--red-700)" }}>
          {locale === "ar"
            ? `الخزينة الحالية مفتوحة من ${last.creationDate} ولم تُقفل — الأرقام تشمل كل الحجوزات من وقتها. اقفلها وافتح خزينة جديدة لليوم.`
            : `This treasury has been open since ${last.creationDate} and was never closed — the figures include every booking since then. Close it and open a new one for today.`}
        </div>
      )}

      {opening && (
        <div style={{ border: "1px solid var(--line)", borderRadius: 12, padding: "20px 24px", background: "var(--surface)", display: "flex", alignItems: "flex-end", gap: 16, flexWrap: "wrap", marginBottom: 22 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 600 }}>{t("treasury.opening")}</span>
            <input type="text" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} placeholder="0.00"
              style={{ width: 160, boxSizing: "border-box", padding: "11px 12px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 14, outline: "none" }} />
          </label>
          <button className="btn btn-brand" disabled={openMutation.isPending} onClick={() => openMutation.mutate()}>{t("action.confirm")}</button>
          <button className="btn" onClick={() => setOpening(false)}>{t("action.cancel")}</button>
        </div>
      )}

      {closing && (
        <div style={{ border: "1px solid var(--line)", borderRadius: 12, padding: "20px 24px", background: "var(--surface)", display: "flex", alignItems: "flex-end", gap: 16, flexWrap: "wrap", marginBottom: 22 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 600 }}>{t("treasury.closing")}</span>
            <input type="text" value={closingBalance} onChange={(e) => setClosingBalance(e.target.value)} placeholder="0.00"
              style={{ width: 160, boxSizing: "border-box", padding: "11px 12px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 14, outline: "none" }} />
          </label>
          <button className="btn btn-brand" disabled={closeMutation.isPending} onClick={() => closeMutation.mutate()}>{t("action.confirm")}</button>
          <button className="btn" onClick={() => setClosing(false)}>{t("action.cancel")}</button>
        </div>
      )}

      <div className="stat-grid" style={{ marginBottom: 22 }}>
        {stats.map((s, i) => {
          const hero = i === stats.length - 1;
          return (
            <div key={s.label} className="fade-up" style={{
              border: hero ? "none" : "1px solid var(--line)", borderRadius: "var(--radius-lg)", padding: 20,
              background: hero ? "var(--ink)" : "var(--surface)", boxShadow: "var(--shadow-sm)",
              display: "flex", flexDirection: "column", gap: 8, animationDelay: `${i * 50}ms`,
            }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: hero ? "rgba(255,255,255,0.62)" : "var(--ink-soft)" }}>{s.label}</span>
              <span style={{ fontSize: hero ? 26 : 20, fontWeight: 800, color: hero ? "var(--color-accent)" : "var(--ink)" }}>{s.value}</span>
            </div>
          );
        })}
      </div>

      <div className="table-scroll" style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)" }}>
        <div style={{ minWidth: 760 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1.4fr 1fr 1fr 1fr 1fr 0.9fr", background: "#FAFBFB" }}>
          {headers.map((h) => (
            <div key={h} style={{ padding: "12px 16px", fontSize: 11, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>{h}</div>
          ))}
        </div>
        {historyLoading && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("common.loading")}</div>}
        {!historyLoading && (history ?? []).length === 0 && <div style={{ padding: 20, color: "var(--ink-soft)" }}>{t("empty.generic")}</div>}
        {(history ?? []).map((r) => (
          <div key={r.id} style={{ display: "grid", gridTemplateColumns: "1.2fr 1.4fr 1fr 1fr 1fr 1fr 0.9fr" }}>
            <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{(r.creationDate ?? r.closingDate)?.slice(0, 10) ?? "—"}</div>
            <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.createdByName}</div>
            <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.openingBalance ?? "—"}</div>
            <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.closingBalance ?? "—"}</div>
            <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.totalReceipts ?? "—"}</div>
            <div style={{ padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--line)" }}>{r.difference ?? "—"}</div>
            <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--line)" }}>
              <Badge tone={r.closingBalance == null ? "blue" : "gray"}>{r.closingBalance == null ? t("treasury.statusOpen") : t("treasury.statusClosed")}</Badge>
            </div>
          </div>
        ))}
        </div>
      </div>
    </div>
  );
}
