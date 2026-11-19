"use client";

export default function PageHeader({
  title,
  count,
  countExtra,
  children,
}: {
  title: string;
  count?: number;
  /** A second badge beside the count, for a screen whose total needs qualifying
   *  (notifications show the whole pile AND how much of it is unread — one bare
   *  number there reads as the unread count and stays put when you clear them). */
  countExtra?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="row-between wrap mb-4">
      <div className="row" style={{ gap: "var(--space-2)" }}>
        <h1 className="page-title">{title}</h1>
        {count !== undefined && (
          <span className="badge badge-gray" style={{ fontSize: "var(--text-sm)" }}>{count}</span>
        )}
        {countExtra}
      </div>
      {children && <div className="header-actions">{children}</div>}
    </div>
  );
}
