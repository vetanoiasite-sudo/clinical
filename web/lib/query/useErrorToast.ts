"use client";

/* Bridges a query's error to the existing toast stack.
 *
 * Pages used to toast inside their own catch block; a query has no catch block, so
 * the error arrives as a value that stays put until the next successful fetch. That
 * makes it easy to toast the same failure again on every re-render, hence the ref:
 * one toast per distinct error, and the guard resets once the query recovers so a
 * later failure is announced again. */
import { useEffect, useRef } from "react";
import { useToast } from "@/contexts/ToastContext";
import { useLocale } from "@/contexts/LocaleContext";

export function useErrorToast(error: unknown, fallbackKey = "empty.generic"): void {
  const { toast } = useToast();
  const { t } = useLocale();
  const announced = useRef<unknown>(null);

  useEffect(() => {
    if (!error) {
      announced.current = null;
      return;
    }
    if (announced.current === error) return;
    announced.current = error;
    // ApiError carries the backend's own Arabic message; anything else falls back.
    toast(error instanceof Error && error.message ? error.message : t(fallbackKey), "error");
  }, [error, toast, t, fallbackKey]);
}
