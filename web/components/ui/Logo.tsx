/* App mark. The Transportation panel's Logo.tsx points at a Garas PNG asset
 * (/garas_logo.png) that doesn't exist in this project — no brand artwork has
 * been supplied for Hospital Clinical yet. This is an inline SVG placeholder
 * (ink circle + gold cross, matching the sidebar/login palette) so the
 * sidebar/login don't 404 an image; swap for real artwork in one place when
 * it's ready, same as the source component's own stated purpose. */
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
      <circle cx="20" cy="20" r="19" fill="#11210D" />
      <path d="M20 10v20M10 20h20" stroke="#E0AC3F" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
