/* HTTP client for the Garas CoreApi — Clinic Reservation module (ExtClinics).
 *
 * Faithful to the documented contract (docs/API_DOCUMENTATION.md): filters/
 * pagination ride in HTTP HEADERS (not query strings), auth is CompanyName +
 * UserToken headers, and every response is the { Result, Errors, Data,
 * PaginationHeader } envelope — identical transport mechanics to the
 * Transportation panel this project's architecture was copied from, because
 * both modules sit on the same Garas CoreApi.
 *
 * Base URL comes from VITE_API_URL (default https://testcoreapi.garassolutions.com
 * — the TEST/STAGING host per docs/API_DOCUMENTATION.md; production is a
 * different host swapped in at build time, same as the source Flutter app).
 * This module runs client-side (pages fetch in effects), so it reads the auth
 * cookie via document.cookie. */

import { AUTH_COOKIE } from "@/lib/auth";
import { demoResponse } from "@/lib/api/demo";
import { requestStarted, requestEnded } from "./progress";

export const API_BASE = (import.meta.env.VITE_API_URL ?? "https://testcoreapi.garassolutions.com").replace(/\/+$/, "");
// Offline demo build: serve canned data, never touch a backend.
const DEMO = import.meta.env.VITE_DEMO === "true";

export interface ErrorItem { ErrorCode: string; ErrorMSG: string }
export interface PaginationHeader { CurrentPage: number; ItemsPerPage: number; TotalItems: number; TotalPages: number }
export interface Envelope<T> {
  Result: boolean;
  Errors: ErrorItem[];
  Data: T;
  PaginationHeader?: PaginationHeader;
  /** The new/affected row id on a write — confirmed from the real
   *  PostResponseModel.fromJson: `json['ID']`, all caps, NOT `Id`/`id`. */
  ID?: string | number;
  Message?: string;
  /** Some read endpoints (every DDL dropdown: percentage types, schedule
   *  statuses, specialties, week days — all share `DoctorScheduleDDLModel`)
   *  put their list under THIS key instead of `Data` — confirmed from
   *  `DoctorScheduleDDLModel.fromJson`: `json["DDLList"]`. */
  DDLList?: unknown;
}

/** Thrown when the envelope reports Result:false (or a row-level rejection
 *  sits in Errors despite Result:true), or the network fails. */
export class ApiError extends Error {
  constructor(public code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

function readAuth(): { companyName?: string; token?: string; userId?: string } {
  if (typeof document === "undefined") return {};
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${AUTH_COOKIE}=`))?.split("=")[1];
  if (!raw) return {};
  try {
    const u = JSON.parse(decodeURIComponent(raw));
    return { companyName: u.companyName, token: u.token, userId: u.userId };
  } catch {
    return {};
  }
}

export function currentUserId(): string | undefined {
  return readAuth().userId;
}

/** Session/auth-failure codes (docs/API_DOCUMENTATION.md "Error handling"):
 *  Err-P1, Err-P2, Err-P200 are all treated as the session having expired —
 *  matching `includes("Err-P2")` also catches Err-P200, so only Err-P1 needs
 *  its own check. */
function isSessionExpired(errors: ErrorItem[]): boolean {
  return errors.some((e) => e.ErrorCode === "Err-P1" || e.ErrorCode?.includes("Err-P2"));
}

type HeaderMap = Record<string, string | number | boolean | undefined | null>;
function toHeaders(map: HeaderMap): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(map)) {
    if (v === undefined || v === null || v === "") continue;
    // Browsers refuse non-Latin characters (e.g. Arabic) in HTTP headers, so
    // an Arabic search term never reached the server. Percent-encode any
    // non-ASCII value; the API decodes it back (see Program.cs).
    const str = String(v);
    out[k] = /[^ -~]/.test(str) ? encodeURIComponent(str) : str;
  }
  return out;
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  opts: { headers?: HeaderMap; body?: unknown; auth?: boolean } = {},
): Promise<Envelope<T>> {
  if (DEMO) {
    const json = demoResponse(method, path, opts.headers as Record<string, unknown>) as Envelope<T>;
    if (!json.Result) {
      const first = (json.Errors ?? [])[0];
      throw new ApiError(first?.ErrorCode ?? "error", first?.ErrorMSG ?? "حدث خطأ");
    }
    return json;
  }

  const { companyName, token } = readAuth();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...toHeaders(opts.headers ?? {}),
  };
  if (opts.auth !== false) {
    if (companyName) headers.CompanyName = companyName;
    if (token) headers.UserToken = token;
  }

  let res: Response;
  requestStarted();
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError("network", "تعذّر الاتصال بالخادم");
  } finally {
    requestEnded();
  }

  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!json || typeof json.Result !== "boolean") {
    throw new ApiError("bad-response", `استجابة غير متوقعة (${res.status})`);
  }
  // Some write endpoints return Result:true with a rejection sitting in Errors
  // (a row-level conflict that never got applied) — treat any populated
  // Errors as failure regardless of Result.
  const errs = json.Errors ?? [];
  if (!json.Result || errs.length > 0) {
    if (isSessionExpired(errs) && typeof window !== "undefined") {
      document.cookie = `${AUTH_COOKIE}=; path=/; max-age=0; samesite=lax`;
      window.location.href = "/ar/login";
    }
    const first = errs[0];
    throw new ApiError(first?.ErrorCode ?? "error", first?.ErrorMSG ?? "حدث خطأ");
  }
  return json;
}

/** GET a Medical/ExtClinics action; filters/pagination go in `headers`. */
export function apiGet<T>(path: string, headers?: HeaderMap): Promise<Envelope<T>> {
  return request<T>("GET", path, { headers });
}
/** POST a Medical/ExtClinics action (writes/moves/approvals). */
export function apiPost<T>(path: string, body?: unknown, headers?: HeaderMap): Promise<Envelope<T>> {
  return request<T>("POST", path, { body, headers });
}
/** Call an arbitrary path (e.g. /User/Login). */
export function apiRaw<T>(method: "GET" | "POST", path: string, opts: { headers?: HeaderMap; body?: unknown; auth?: boolean } = {}): Promise<Envelope<T>> {
  return request<T>(method, path, opts);
}

/** Flatten a nested object into ASP.NET model-binding form keys (`a.b`, `a[0].c`). */
function appendForm(form: FormData, value: unknown, prefix = ""): void {
  if (value === undefined || value === null) return;
  if (value instanceof File || value instanceof Blob) {
    form.append(prefix, value);
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => appendForm(form, v, `${prefix}[${i}]`));
  } else if (typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      appendForm(form, v, prefix ? `${prefix}.${k}` : k);
    }
  } else {
    form.append(prefix, String(value));
  }
}

/** POST a multipart/form-data action — only `/Medical/CreateDoctorUser` (photo
 *  upload) uses this per docs/API_DOCUMENTATION.md's transport-mechanics note.
 *
 *  2026-11-12: this had never checked `DEMO` at all — unlike `request()`,
 *  it always did a real `fetch()` to the real backend regardless of demo
 *  mode. Invisible until now because no page called `addDoctorUser` (the
 *  only caller) before the Add Doctor dialog was built this session;
 *  surfaced immediately as a live "Invalid Company Name" error in what
 *  should have been an offline demo build. */
export async function apiForm<T>(path: string, payload: Record<string, unknown>, extraHeaders: Record<string, string | number | undefined> = {}): Promise<Envelope<T>> {
  if (DEMO) {
    const json = demoResponse("POST", path, extraHeaders as Record<string, unknown>) as Envelope<T>;
    if (!json.Result) {
      const first = (json.Errors ?? [])[0];
      throw new ApiError(first?.ErrorCode ?? "error", first?.ErrorMSG ?? "حدث خطأ");
    }
    return json;
  }

  const form = new FormData();
  appendForm(form, payload);
  const { companyName, token } = readAuth();
  const headers: Record<string, string> = { Accept: "application/json" }; // no Content-Type: the browser sets the boundary
  if (companyName) headers.CompanyName = companyName;
  if (token) headers.UserToken = token;
  for (const [k, v] of Object.entries(extraHeaders)) {
    if (v !== undefined && v !== null && v !== "") headers[k] = String(v);
  }

  let res: Response;
  requestStarted();
  try {
    res = await fetch(`${API_BASE}${path}`, { method: "POST", headers, body: form });
  } catch {
    throw new ApiError("network", "تعذّر الاتصال بالخادم");
  } finally {
    requestEnded();
  }
  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!json || typeof json.Result !== "boolean") throw new ApiError("bad-response", `استجابة غير متوقعة (${res.status})`);
  if (!json.Result || (json.Errors ?? []).length > 0) {
    const first = (json.Errors ?? [])[0];
    throw new ApiError(first?.ErrorCode ?? "error", first?.ErrorMSG ?? "حدث خطأ");
  }
  return json;
}
