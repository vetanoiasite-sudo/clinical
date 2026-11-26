"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useField } from "./Field";
import { IconCalendar, IconChevronDown } from "./Icons";

const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const AR_DOW_LETTER = ["ح", "ن", "ث", "ر", "خ", "ج", "س"]; // Sun..Sat, matched by index below
const EN_DOW_LETTER = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parseISO(v: string): Date | undefined {
  if (!v) return undefined;
  const [y, m, d] = v.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d);
}
function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
// Calendar grid, Saturday-first (Egypt's week — matches the Weekday dropdown
// and the Doctor Schedule day strip elsewhere in this app).
function buildMonthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 1) % 7; // days since the preceding Saturday
  const start = new Date(year, month, 1 - startOffset);
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/** Modern replacement for `<input type="date">` — the native control looks
 *  and behaves differently per browser/OS and doesn't match the rest of
 *  this app's design at all. Same event shape as a native input
 *  (`onChange({ target: { value } })` with a "YYYY-MM-DD" string), so it
 *  drops into any existing `onChange={(e) => setX(e.target.value)}`
 *  handler unchanged. */
export default function DatePicker({
  value, onChange, disabled, style, "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (e: { target: { value: string } }) => void;
  disabled?: boolean;
  style?: React.CSSProperties;
  "aria-label"?: string;
}) {
  const { locale } = useLocale();
  const field = useField();
  const [open, setOpen] = useState(false);
  const selected = parseISO(value);
  const [viewDate, setViewDate] = useState(() => selected ?? new Date());
  const ref = useRef<HTMLDivElement>(null);
  const months = locale === "ar" ? AR_MONTHS : EN_MONTHS;
  const dowLetters = locale === "ar" ? AR_DOW_LETTER : EN_DOW_LETTER;
  // Saturday-first order of the Sun-indexed letter arrays above.
  const dowHeader = [6, 0, 1, 2, 3, 4, 5].map((i) => dowLetters[i]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    if (open) setViewDate(selected ?? new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const label = selected
    ? locale === "ar"
      ? `${selected.getDate()} ${AR_MONTHS[selected.getMonth()]} ${selected.getFullYear()}`
      : `${EN_MONTHS[selected.getMonth()]} ${selected.getDate()}, ${selected.getFullYear()}`
    : "—";

  const today = new Date();
  const grid = buildMonthGrid(viewDate.getFullYear(), viewDate.getMonth());

  const commit = (d: Date) => {
    onChange({ target: { value: toISO(d) } });
    setOpen(false);
  };

  return (
    <div className="combo" ref={ref} style={style}>
      <button
        type="button"
        className={`input${field.invalid ? " input-error" : ""}`}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: 8, cursor: disabled ? "not-allowed" : "pointer" }}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => { if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); } }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        id={field.id}
        aria-describedby={field.describedBy}
        aria-invalid={field.invalid || undefined}
        aria-required={field.required || undefined}
      >
        <span className="row" style={{ gap: 6, color: selected ? "var(--text-heading)" : "var(--text-muted)" }}>
          <IconCalendar style={{ width: 15, height: 15, flexShrink: 0 }} />
          <span dir="ltr" style={{ whiteSpace: "nowrap" }}>{label}</span>
        </span>
        <IconChevronDown style={{ width: 14, height: 14, color: "var(--text-muted)", flexShrink: 0 }} />
      </button>

      {open && !disabled && (
        <div className="combo-menu date-popover" role="dialog">
          <div className="date-nav">
            <button type="button" className="icon-btn" aria-label={locale === "ar" ? "الشهر السابق" : "Previous month"}
              onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}>
              <IconChevronDown style={{ width: 14, height: 14, transform: "rotate(90deg)" }} />
            </button>
            {/* Month + year jump selects — without these, reaching a birth
                date decades back meant clicking "previous month" hundreds
                of times, which made editing a patient's birth date
                effectively impossible. */}
            <span className="date-nav-label" style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <select
                aria-label={locale === "ar" ? "الشهر" : "Month"}
                value={viewDate.getMonth()}
                onChange={(e) => setViewDate(new Date(viewDate.getFullYear(), Number(e.target.value), 1))}
                style={{ border: "1px solid var(--line)", borderRadius: 8, padding: "3px 6px", fontSize: 13, background: "#FFFFFF", fontFamily: "inherit" }}
              >
                {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
              <select
                aria-label={locale === "ar" ? "السنة" : "Year"}
                value={viewDate.getFullYear()}
                onChange={(e) => setViewDate(new Date(Number(e.target.value), viewDate.getMonth(), 1))}
                style={{ border: "1px solid var(--line)", borderRadius: 8, padding: "3px 6px", fontSize: 13, background: "#FFFFFF", fontFamily: "inherit" }}
              >
                {Array.from({ length: today.getFullYear() + 5 - 1920 + 1 }, (_, i) => today.getFullYear() + 5 - i).map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </span>
            <button type="button" className="icon-btn" aria-label={locale === "ar" ? "الشهر التالي" : "Next month"}
              onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}>
              <IconChevronDown style={{ width: 14, height: 14, transform: "rotate(-90deg)" }} />
            </button>
          </div>

          <div className="date-grid date-grid-header">
            {dowHeader.map((d, i) => <span key={i}>{d}</span>)}
          </div>
          <div className="date-grid">
            {grid.map((d, i) => {
              const inMonth = d.getMonth() === viewDate.getMonth();
              const isToday = sameDay(d, today);
              const isSelected = selected && sameDay(d, selected);
              return (
                <button
                  key={i} type="button"
                  className={`date-cell${inMonth ? "" : " muted"}${isToday ? " today" : ""}${isSelected ? " selected" : ""}`}
                  onClick={() => commit(d)}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
