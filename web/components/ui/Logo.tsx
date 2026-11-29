/* App mark — the VETANOIA Solutions "g" (public/vetanoia-logo.png, the
 * supplied artwork with its grey background made transparent). `size` is the
 * rendered HEIGHT; the mark is taller than wide (296×504), so width follows. */
export default function Logo({ size = 34, alt = "" }: { size?: number; alt?: string }) {
  return (
    <img
      src="/vetanoia-logo.png"
      alt={alt}
      aria-hidden={alt ? undefined : true}
      height={size}
      width={Math.round((size * 296) / 504)}
      style={{ flexShrink: 0, display: "block", objectFit: "contain" }}
    />
  );
}
