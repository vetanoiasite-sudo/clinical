"use client";

import { useLocale } from "@/contexts/LocaleContext";

/* The app name set as a wordmark rather than a label.

   Two parts, two weights: the name carries the emphasis and the qualifier
   recedes behind it — "جرس" reads first, "للنقل" tells you what it is. Set as
   one flat string both halves compete for attention and the whole thing reads
   as a caption.

   The colour is inherited, not set: the mark sits on the navy sidebar and on the
   login panel, and both already establish the right ink. The recessive half is
   made recessive with opacity so it stays correct on either surface, and in
   either theme, without a second colour token to keep in sync. */
export default function Wordmark({ size = "var(--text-base)" }: { size?: string }) {
  const { t } = useLocale();

  return (
    <span className="wordmark" style={{ fontSize: size }}>
      <b>{t("appNameMark")}</b>
      <span>{t("appNameSuffix")}</span>
    </span>
  );
}
