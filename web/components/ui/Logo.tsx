/* App mark — a bell ("جرس", a play on the Garas name), dark ink on the brand
 * gold. `BellGlyph` is the bare bell for places that already draw their own
 * gold tile (the login brand mark); `Logo` is the full tile. The same shape
 * is in public/favicon.svg — keep the two in sync. */

const BELL_BODY =
  "M12 2.6c.9 0 1.6.7 1.6 1.6v.5c2.6.7 4.4 3.1 4.4 5.8v3.9l1.7 2.3c.4.6 0 1.4-.7 1.4H5c-.7 0-1.1-.8-.7-1.4L6 14.4v-3.9c0-2.7 1.8-5.1 4.4-5.8v-.5c0-.9.7-1.6 1.6-1.6Z";
const BELL_CLAPPER = "M9.7 19.3h4.6a2.3 2.3 0 0 1-4.6 0Z";

export function BellGlyph({ size = 22, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d={BELL_BODY} fill={color} />
      <path d={BELL_CLAPPER} fill={color} />
    </svg>
  );
}

export default function Logo({ size = 34, alt = "" }: { size?: number; alt?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      style={{ flexShrink: 0 }}
    >
      <rect x="0" y="0" width="40" height="40" rx="12" fill="#E0AC3F" />
      <g transform="translate(8 8)">
        <path d={BELL_BODY} fill="#11210D" />
        <path d={BELL_CLAPPER} fill="#11210D" />
      </g>
    </svg>
  );
}
