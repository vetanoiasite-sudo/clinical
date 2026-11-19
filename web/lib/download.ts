/* Helpers for downloading backend-generated files.

   IMPORTANT: the Transportation Excel endpoints do NOT return base64 — the
   server writes the workbook under wwwroot and puts its URL in the envelope
   Data (verified against the live CoreApi). Use fileUrl/openFileUrl for those.
   The base64 helpers below are only for payloads that really are base64;
   running atob() on a URL throws, which silently broke the deductions export
   while it still looked correct in Postman. */

import { API_BASE } from "@/lib/api/client";

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Decode a base64 string into a Blob (defaults to the .xlsx MIME type). */
export function base64ToBlob(base64: string, type = XLSX_MIME): Blob {
  const bytes = atob(base64 ?? "");
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new Blob([arr], { type });
}

/** Trigger a browser download for a Blob under the given file name. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Decode a base64 .xlsx payload and download it in one step. */
export function saveBase64Xlsx(base64: string, filename: string): void {
  saveBlob(base64ToBlob(base64), filename);
}

/* The CoreApi's Excel endpoints don't return base64 — they write the workbook
   under wwwroot and put its URL in Data, e.g.
     "https://transportationapi.garassolutions.com//Attachments\\garastest\\Excel\\file.xlsx".
   The URL is normalised here (backslashes, doubled slashes, and the reference
   config's hardcoded host, which is not where this API actually runs). */

/** Turn the backend's file path/URL into one the browser can fetch. */
export function fileUrl(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = String(raw).replace(/\\/g, "/");
  const apiBase = API_BASE;
  // Absolute URL from the server: keep only the path and re-root it on the API
  // we're actually talking to.
  const m = cleaned.match(/^https?:\/\/[^/]+\/(.*)$/i);
  const path = m ? m[1] : cleaned.replace(/^\/+/, "");
  return `${apiBase}/${path.replace(/\/{2,}/g, "/")}`;
}

/** Open a backend-generated file (Excel report) in a new tab / download it. */
export function openFileUrl(raw?: string | null, filename?: string): void {
  const url = fileUrl(raw);
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  if (filename) a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
