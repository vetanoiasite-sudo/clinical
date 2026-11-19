"use client";

import { useEffect, useState } from "react";
import { onProgress } from "@/lib/api/progress";

/* The boot splash, brought inside the app.

   index.html paints the same mark while the bundle loads, but that only happens
   on a hard load — and the app always starts on the dashboard, so it looked like
   loading "only worked there". This is the same logo and the same bar, shown
   whenever an API call is in flight, on every screen.

   It never blocks: `pointer-events: none`, so a slow request cannot trap the
   user. The backdrop is the page colour at 82%, enough to quiet the content
   behind without hiding where you are.

   The 260ms delay is the whole point of the timer. An overlay that flashes on
   every quick filter reads as a stutter; a request that finishes fast should
   look instant. Only a wait long enough to notice gets a picture. */
const SHOW_AFTER_MS = 260;

export default function LoadingOverlay() {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const stop = onProgress((active) => {
      if (active > 0) {
        if (timer === undefined) timer = setTimeout(() => setBusy(true), SHOW_AFTER_MS);
      } else {
        if (timer !== undefined) {
          clearTimeout(timer);
          timer = undefined;
        }
        setBusy(false);
      }
    });

    return () => {
      stop();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  // aria-hidden: ambient. Screens announce their own results, and a live region
  // firing on every keystroke-triggered fetch would be noise.
  return (
    <div className={`loading-overlay${busy ? " on" : ""}`} aria-hidden>
      <svg width={44} height={44} viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="19" fill="#11210D" />
        <path d="M20 10v20M10 20h20" stroke="#E0AC3F" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span><i /></span>
    </div>
  );
}
