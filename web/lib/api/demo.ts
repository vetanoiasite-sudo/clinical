/* Offline demo mode. When VITE_DEMO=true the HTTP client never hits a backend —
 * it returns canned responses so the whole app runs from a static build with
 * no server or DB. Writes return a generic success; reads return an empty
 * list unless a canned entry exists in demo-data.json.
 *
 * Stub, unlike the Transportation panel's version: demo-data.json is still
 * empty here — no real clinical data has been captured into it yet. Every
 * screen renders its empty state in demo mode until that capture happens. */
import demoData from "./demo-data.json";

const DATA = demoData as unknown as Record<string, unknown>;

interface Envelope {
  Result: boolean;
  Errors: { ErrorCode: string; ErrorMSG: string }[];
  Data: unknown;
  /** All caps — confirmed from the real PostResponseModel.fromJson
   *  (`json['ID']`), see lib/api/client.ts's Envelope for the same note. */
  ID?: string | number;
  Message?: string;
  [k: string]: unknown;
}

const ok = (data: unknown = null, extra: Partial<Envelope> = {}): Envelope => ({ Result: true, Errors: [], Data: data, ...extra });

/** Resolve a canned response for a request (mirrors the real endpoints). */
export function demoResponse(method: "GET" | "POST", path: string, _headers?: Record<string, unknown>): Envelope {
  if (path === "/User/Login") {
    const login = DATA.__login as Envelope | undefined;
    return login ?? ok("demo-token", { Name: "أحمد النظام", UserID: "1", RoleList: [{ RoleID: 1, RoleName: "clinic_admin" }] });
  }
  if (path === "/User/Logout") return ok(true);

  const cached = DATA[path] as Envelope | undefined;
  if (cached) return cached;

  // All writes succeed (no persistence in the demo); all reads return empty.
  return method === "POST" ? ok(null, { ID: "1", Message: "" }) : ok([]);
}
