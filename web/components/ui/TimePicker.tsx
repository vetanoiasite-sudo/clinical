"use client";

import { useEffect, useRef, useState } from "react";
import { useField } from "./Field";
import { IconChevronDown, IconClock } from "./Icons";
import { formatTime } from "@/lib/datetime";

const STEP_MIN = 15;
const OPTIONS: string[] = Array.from({ length: (24 * 60) / STEP_MIN }, (_, i) => {
  const m = i * STEP_MIN;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

/** Modern replacement for `<input type="time">` — a scrollable list of
 *  quarter-hour slots instead of the native browser's inconsistent spinner
 *  control. Same event shape as a native input
 *  (`onChange({ target: { value } })` with an "HH:MM" string), so it
 *  drops into any existing `onChange={(e) => setX(e.target.value)}`
 *  handler unchanged. */
export default function TimePicker({
  value, onChange, disabled, style, "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (e: { target: { value: string } }) => void;
  disabled?: boolean;
  style?: React.CSSProperties;
  "aria-label"?: string;
}) {
  const field = useField();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const normalized = value ? value.slice(0, 5) : "";
  const selectedIndex = Math.max(0, OPTIONS.indexOf(normalized));

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    if (!open) return;
    setActive(selectedIndex);
    const id = requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLElement>(`[data-i="${selectedIndex}"]`)?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const commit = (t: string) => {
    onChange({ target: { value: t } });
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.min(active + 1, OPTIONS.length - 1);
      setActive(next);
      listRef.current?.querySelector<HTMLElement>(`[data-i="${next}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.max(active - 1, 0);
      setActive(next);
      listRef.current?.querySelector<HTMLElement>(`[data-i="${next}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      commit(OPTIONS[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className="combo" ref={ref} style={style}>
      <button
        type="button"
        className={`input${field.invalid ? " input-error" : ""}`}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: 8, cursor: disabled ? "not-allowed" : "pointer" }}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onKey}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        id={field.id}
        aria-describedby={field.describedBy}
        aria-invalid={field.invalid || undefined}
        aria-required={field.required || undefined}
      >
        <span className="row" style={{ gap: 6, color: normalized ? "var(--text-heading)" : "var(--text-muted)" }}>
          <IconClock style={{ width: 15, height: 15, flexShrink: 0 }} />
          <span dir="ltr">{normalized ? formatTime(normalized) : "—"}</span>
        </span>
        <IconChevronDown style={{ width: 14, height: 14, color: "var(--text-muted)", flexShrink: 0 }} />
      </button>

      {open && !disabled && (
        <div className="combo-menu time-popover" role="listbox" ref={listRef} onKeyDown={onKey}>
          {OPTIONS.map((t, i) => (
            <div
              key={t} data-i={i} role="option" aria-selected={t === normalized}
              className={`combo-opt${t === normalized ? " selected" : ""}${i === active ? " active" : ""}`}
              dir="ltr"
              onMouseEnter={() => setActive(i)}
              onClick={() => commit(t)}
            >
              {formatTime(t)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
