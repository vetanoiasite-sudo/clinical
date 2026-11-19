"use client";

import { useState, useRef, useEffect, useId } from "react";
import { IconChevronDown, IconX, IconSearch } from "./Icons";
import { useLocale } from "@/contexts/LocaleContext";
import { useField } from "./Field";

export interface Option {
  value: string;
  label: string;
}

/** Master searchable dropdown.
 *  States: default / open / loading / empty / disabled-with-reason / selected.
 *  Fully keyboard operable (WCAG 2.1.1 / 4.1.2 · doc §14.4):
 *  arrows move the active option, Enter selects, Esc closes, Home/End jump. */
export default function Combobox({
  options,
  value,
  onChange,
  placeholder,
  disabled,
  disabledReason,
  clearable = true,
  loading = false,
  onSearch,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
}: {
  options: Option[];
  value?: string;
  onChange: (value: string | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  disabledReason?: string;
  clearable?: boolean;
  loading?: boolean;
  /** When set, the query is debounced back to the parent to fetch options
   *  server-side — so search reaches records beyond the loaded page. */
  onSearch?: (query: string) => void;
  /** Ask the parent for the next page. Paired with [hasMore]/[loadingMore].
   *
   *  The endpoints behind these dropdowns are paginated, so every list here was
   *  really "the first N rows" — a student past the cap simply did not exist as
   *  far as the picker was concerned, with nothing on screen to say so. The
   *  parent appends the next page to `options`; because the rows are appended
   *  rather than replaced, the browser keeps the scroll position exactly where
   *  the reader left it. */
  onLoadMore?: () => void;
  /** Whether the server has more rows past the ones in [options]. */
  hasMore?: boolean;
  /** A page is in flight — keeps the scroll handler from asking twice. */
  loadingMore?: boolean;
}) {
  const { t } = useLocale();
  const field = useField();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /* The SCROLLING element is `.combo-menu`, not the listbox inside it —
     `max-height: 260px; overflow-y: auto` lives on the menu (globals.css). The
     listbox has no overflow of its own, so it never scrolls and never fires a
     scroll event: the paging handler was bound to an element that could not
     move. */
  const menuRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optId = (i: number) => `${baseId}-opt-${i}`;

  /* Server-side search: the query is debounced back to the parent so the dropdown
     can reach records past the loaded pages (e.g. all students).
     *
     *  CLEARING is reported too. It used to bail on an empty query, so the parent
     *  was never told the search was over: it kept serving the matches for a term
     *  the box no longer showed, and — because "more pages?" is answered for THAT
     *  term — a search with fewer than a page of hits also killed paging for the
     *  whole list. Sending "" puts the parent back on the unfiltered set, whose
     *  pages are already cached, so the first twenty come back instantly. */
  const onSearchRef = useRef(onSearch);
  onSearchRef.current = onSearch;
  const searchedRef = useRef(false);
  useEffect(() => {
    const cb = onSearchRef.current;
    if (!cb) return;
    const term = query.trim();
    // Nothing to undo before the first real search — this also keeps the mount
    // from firing a redundant ""-search over the list it is already showing.
    if (!term && !searchedRef.current) return;
    searchedRef.current = !!term;
    const id = setTimeout(() => cb(term), 300);
    return () => clearTimeout(id);
  }, [query]);

  const selected = options.find((o) => o.value === value);
  const filtered = loading ? [] : options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // when opening, focus the search and reset the active option
  useEffect(() => {
    if (open) {
      setActive(0);
      const id = requestAnimationFrame(() => searchRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  // keep the active option scrolled into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`#${CSS.escape(optId(active))}`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Paging, ported from the Flutter app's dropdowns (TransportationLineDropdown
     + TransportationProvider), so both clients behave the same way:

       if (maxScrollExtent == offset && totalItems > list.length) {
         currentPage++; fetch();
       }
       ... currentPage == 1 ? list = data : list = list + data;

     Three things follow from that, and all three matter:

     · The test is the scroll POSITION reaching the very bottom — not a sentinel
       coming into view, and not a screenful early. Nothing loads until the
       reader is actually standing on the last row.
     · The guard is "the server has more than we hold", which is `hasMore` here.
     · Nothing touches the scroll afterwards. The new rows are APPENDED, so
       `scrollTop` keeps its value, and since the fetch fired at the old bottom
       that value leaves the reader parked on the last row of the old list. The
       standing-still is a consequence of appending at the bottom, not a separate
       step — which is why the explicit scrollIntoView I had before was wrong. */
  const onListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!onLoadMore || !hasMore || loadingMore || loading) return;
    const el = e.currentTarget;
    // Dart compares the two exactly; a browser reports fractional pixels at
    // non-integer zoom or device-pixel ratios, so the bottom is "within 1px".
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 1;
    if (atBottom) onLoadMore();
  };

  const commit = (o: Option) => {
    onChange(o.value);
    setOpen(false);
    setQuery("");
  };

  const onTriggerKey = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(true);
    }
  };

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(filtered.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[active]) commit(filtered[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className="combo" ref={ref}>
      <button
        type="button"
        className={`select${field.invalid ? " input-error" : ""}`}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", textAlign: "start" }}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKey}
        title={disabled ? disabledReason : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        id={field.id}
        aria-describedby={field.describedBy}
        aria-invalid={field.invalid || undefined}
        aria-required={field.required || undefined}
      >
        <span style={{ color: selected ? "var(--text-heading)" : "var(--gray-400)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {selected ? selected.label : disabled && disabledReason ? disabledReason : placeholder ?? t("action.search")}
        </span>
        <span className="row" style={{ gap: 4 }}>
          {selected && clearable && !disabled && (
            // role="button" span (not a <button>) so it can live inside the
            // trigger <button> without producing invalid nested-button markup.
            <span
              role="button"
              tabIndex={-1}
              className="icon-btn"
              aria-label={t("action.close")}
              onClick={(e) => {
                e.stopPropagation();
                onChange(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange(undefined);
                }
              }}
              style={{ width: 22, height: 22, display: "inline-flex", alignItems: "center", justifyContent: "center" }}
            >
              <IconX style={{ width: 14, height: 14 }} />
            </span>
          )}
          <IconChevronDown style={{ width: 16, height: 16 }} />
        </span>
      </button>

      {open && !disabled && (
        <div className="combo-menu" ref={menuRef} onScroll={onListScroll}>
          <div className="combo-search">
            <div className="row" style={{ gap: 6, border: "1px solid var(--border-base)", borderRadius: "var(--radius-base)", padding: "4px 8px" }}>
              <IconSearch style={{ width: 15, height: 15, color: "var(--gray-400)" }} />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                onKeyDown={onSearchKey}
                placeholder={t("action.search")}
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-activedescendant={filtered[active] ? optId(active) : undefined}
                style={{ border: "none", outline: "none", width: "100%", fontSize: "var(--text-sm)", background: "transparent", color: "var(--text-heading)" }}
              />
            </div>
          </div>

          <div role="listbox" id={listId} ref={listRef}>
            {loading ? (
              <div className="combo-empty row" style={{ justifyContent: "center", gap: 8 }}>
                <span className="spinner spinner-brand" style={{ width: 16, height: 16 }} />
                <span>{t("common.loading")}</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="combo-empty">{t("empty.generic")}</div>
            ) : (
              filtered.map((o, i) => (
                <div
                  key={o.value}
                  id={optId(i)}
                  role="option"
                  aria-selected={o.value === value}
                  className={`combo-opt${o.value === value ? " selected" : ""}${i === active ? " active" : ""}`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => commit(o)}
                >
                  {o.label}
                </div>
              ))
            )}
            {/* Only while a page is actually in flight. It sits BELOW the rows,
                so it never shifts the ones already on screen. */}
            {loadingMore && (
              <div className="combo-empty row" style={{ justifyContent: "center", gap: 8 }}>
                <span className="spinner spinner-brand" style={{ width: 14, height: 14 }} />
                <span>{t("common.loading")}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
