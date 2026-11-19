"use client";

/* The shared table.
 *
 * Rendering is deliberately still ours: the markup, the CSS classes and the
 * narrow-screen column collapse below are what make this table look like the rest
 * of the app. TanStack Table is used headlessly, for the ROW MODEL only — it owns
 * sorting and pagination and hands back the rows to draw. None of the existing
 * props changed, so the eleven screens using this component did not have to be
 * touched; sorting is opt-in per table via `sortable`. */
import { useState, useEffect, useMemo, type ReactNode } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { EmptyState } from "./EmptyState";
import { useLocale } from "@/contexts/LocaleContext";
import { IconChevronDown } from "./Icons";

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T, index: number) => ReactNode;
  width?: string;
  align?: "start" | "center" | "end";
  /** "secondary" columns collapse into an expandable row on narrow screens (UX4). */
  priority?: "primary" | "secondary";
  /**
   * What this column sorts by. Needed whenever the cell is computed rather than a
   * field — a remaining balance, a rounds summary, a badge — because `key` then
   * names nothing on the row. Without it the column falls back to `row[key]`.
   */
  sortValue?: (row: T) => string | number | Date | null | undefined;
  /** Force this column in or out of sorting while the table is `sortable`. */
  sortable?: boolean;
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatches(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return matches;
}

/* Arabic collation, not code-point order: the alef forms have to sort together,
   and a numeric run inside a name has to read as a number, so that
   "كابلات 2" comes before "كابلات 10" instead of after it. */
const collator = new Intl.Collator("ar", { numeric: true, sensitivity: "base" });

function compareValues(a: unknown, b: unknown): number {
  // Blanks sort last in both directions — an empty cell is never "the smallest".
  const aEmpty = a === null || a === undefined || a === "";
  const bEmpty = b === null || b === undefined || b === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}

/** A column can be sorted when it says so, or when `key` names a plain value on the row. */
function resolveSortable<T>(c: Column<T>, sample: T | undefined): boolean {
  if (c.sortable !== undefined) return c.sortable;
  if (c.sortValue) return true;
  if (!sample) return false;
  const v = (sample as Record<string, unknown>)[c.key];
  return v === null || ["string", "number", "boolean"].includes(typeof v);
}

export default function DataTable<T extends { id: string }>({
  columns,
  rows,
  loading,
  emptyMessage,
  emptyAction,
  toolbar,
  pageSize = 20,
  sortable = false,
  paginated = true,
}: {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  emptyMessage: string;
  emptyAction?: ReactNode;
  toolbar?: ReactNode;
  pageSize?: number;
  /**
   * Turn OFF the built-in pager. Set it wherever the caller is already paging the
   * rows itself — a screen that pages server-side hands this table one page, and the
   * footer would then count that page ("1–20 of 50") as though it were the whole
   * result, under a second pager that says otherwise.
   */
  paginated?: boolean;
  /**
   * Turn on click-to-sort headers. Off by default, and deliberately so: this table
   * paginates whatever array it is handed, so on a screen that pages SERVER-side it
   * would only ever sort the twenty rows on screen — which reads as a broken sort,
   * not a feature. Turn it on where the whole result set is in `rows`.
   */
  sortable?: boolean;
}) {
  const { t } = useLocale();
  const [size, setSize] = useState(pageSize);
  const [pageIndex, setPageIndex] = useState(0);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  // On narrow screens, hide "secondary" columns and reveal them per-row on demand.
  const narrow = useMediaQuery("(max-width: 768px)");
  const secondary = columns.filter((c) => c.priority === "secondary");
  const collapsing = narrow && secondary.length > 0;
  const visibleCols = collapsing ? columns.filter((c) => c.priority !== "secondary") : columns;
  const colCount = visibleCols.length + (collapsing ? 1 : 0);

  /* Minimal defs: the table never renders through these, it only needs one value
     per column to sort on. Hence accessorFn and nothing else. */
  const sample = rows[0];
  const tableColumns = useMemo<ColumnDef<T>[]>(
    () =>
      columns.map((c) => ({
        id: c.key,
        accessorFn: (row: T) =>
          c.sortValue ? c.sortValue(row) : (row as Record<string, unknown>)[c.key],
        enableSorting: sortable && resolveSortable(c, sample),
        sortingFn: (a, b, id) => compareValues(a.getValue(id), b.getValue(id)),
      })),
    [columns, sortable, sample],
  );

  // With the pager off the whole (sorted) set is rendered, so there is no page model.
  const effectiveSize = paginated ? size : Math.max(rows.length, 1);

  const table = useReactTable({
    data: rows,
    columns: tableColumns,
    state: { sorting, pagination: { pageIndex: paginated ? pageIndex : 0, pageSize: effectiveSize } },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const totalPages = Math.max(1, table.getPageCount());
  /* Clamp rather than reset: the row set can shrink under a filter while the user
     sits on a later page — the same thing the old Math.min(page, totalPages) did. */
  const current = Math.min(pageIndex, totalPages - 1);
  useEffect(() => {
    if (pageIndex !== current) setPageIndex(current);
  }, [pageIndex, current]);

  const start = paginated ? current * size : 0;
  const pageRows = table.getRowModel().rows;

  const goTo = (zeroBased: number) => {
    setExpanded(null);
    setPageIndex(Math.max(0, Math.min(zeroBased, totalPages - 1)));
  };

  return (
    <div className="stack" style={{ gap: "var(--space-3)" }}>
      {toolbar && <div className="card card-pad" style={{ padding: "var(--space-3) var(--space-4)" }}>{toolbar}</div>}
      <div className="table-wrap">
        {loading ? (
          <table className="data" aria-busy="true">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key} scope="col" style={{ width: c.width, textAlign: c.align ?? "start" }}>
                    {c.header || <span className="sr-only">{t("common.actions")}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: Math.min(size, 8) }).map((_, r) => (
                <tr key={r}>
                  {columns.map((c) => (
                    <td key={c.key}><span className="skel" /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : rows.length === 0 ? (
          <EmptyState message={emptyMessage} action={emptyAction} />
        ) : (
          <>
            <table className="data">
              <thead>
                <tr>
                  {collapsing && <th scope="col" style={{ width: 40 }}><span className="sr-only">{t("action.details")}</span></th>}
                  {visibleCols.map((c) => {
                    const col = table.getColumn(c.key);
                    const canSort = !!col?.getCanSort();
                    const dir = col?.getIsSorted();
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        style={{ width: c.width, textAlign: c.align ?? "start" }}
                        aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : canSort ? "none" : undefined}
                      >
                        {canSort ? (
                          <button
                            type="button"
                            className="th-sort"
                            onClick={() => { setExpanded(null); col!.toggleSorting(); }}
                          >
                            <span>{c.header}</span>
                            {/* Dimmed until this column is the one being sorted, so the
                                affordance is there without shouting on every header. */}
                            <IconChevronDown
                              aria-hidden
                              style={{
                                width: 14,
                                height: 14,
                                opacity: dir ? 1 : 0.3,
                                transform: dir === "asc" ? "rotate(180deg)" : "none",
                                transition: "transform 120ms, opacity 120ms",
                              }}
                            />
                          </button>
                        ) : (
                          c.header || <span className="sr-only">{t("common.actions")}</span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r, i) => {
                  const row = r.original;
                  /* Position in the order on screen, so "#" stays sequential — the
                     same number the old `start + i` produced. */
                  const idx = start + i;
                  const isOpen = expanded === row.id;
                  return (
                    <FragmentRow key={row.id}>
                      <tr>
                        {collapsing && (
                          <td style={{ width: 40 }}>
                            <button
                              className="row-expand"
                              aria-expanded={isOpen}
                              aria-label={t("action.details")}
                              onClick={() => setExpanded(isOpen ? null : row.id)}
                            >
                              <IconChevronDown style={{ transform: isOpen ? "rotate(180deg)" : "none" }} />
                            </button>
                          </td>
                        )}
                        {visibleCols.map((c) => (
                          <td key={c.key} style={{ textAlign: c.align ?? "start" }}>
                            {c.render ? c.render(row, idx) : (row as Record<string, ReactNode>)[c.key]}
                          </td>
                        ))}
                      </tr>
                      {collapsing && isOpen && (
                        <tr className="row-detail">
                          <td colSpan={colCount}>
                            <dl className="detail-grid">
                              {secondary.map((c) => (
                                <div key={c.key}>
                                  <dt>{c.header}</dt>
                                  <dd>{c.render ? c.render(row, idx) : (row as Record<string, ReactNode>)[c.key]}</dd>
                                </div>
                              ))}
                            </dl>
                          </td>
                        </tr>
                      )}
                    </FragmentRow>
                  );
                })}
              </tbody>
            </table>
            {paginated && (
            <div className="pagination">
              <div className="row" style={{ gap: "var(--space-2)" }}>
                <span className="muted text-sm">{t("common_perPage")}</span>
                <select
                  className="select"
                  style={{ width: "auto", padding: "0.3rem 0.5rem" }}
                  value={size}
                  onChange={(e) => {
                    setSize(Number(e.target.value));
                    setPageIndex(0);
                  }}
                >
                  {[10, 20, 50].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <span className="muted text-sm">
                  {start + 1}–{Math.min(start + size, rows.length)} {t("common_of")} {rows.length}
                </span>
              </div>
              <div className="pager">
                <button disabled={current <= 0} onClick={() => goTo(current - 1)} aria-label={t("common.prev")}>‹</button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => Math.abs(p - (current + 1)) <= 2 || p === 1 || p === totalPages)
                  .map((p, idx, arr) => (
                    <span key={p} className="row">
                      {idx > 0 && arr[idx - 1] !== p - 1 && <span className="muted">…</span>}
                      <button
                        className={p === current + 1 ? "active" : ""}
                        aria-current={p === current + 1 ? "page" : undefined}
                        onClick={() => goTo(p - 1)}
                      >
                        {p}
                      </button>
                    </span>
                  ))}
                <button disabled={current >= totalPages - 1} onClick={() => goTo(current + 1)} aria-label={t("common.next")}>›</button>
              </div>
            </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Renders multiple sibling <tr>s without an extra wrapper element. */
function FragmentRow({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
