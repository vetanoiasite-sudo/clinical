/* Rooms service — docs/API_DOCUMENTATION.md "Rooms" (#12-13),
 * docs/DEEP_DIVE_ADMIN_DIALOGS.md §5 (AddRoomPopup). */
import type { Room } from "@/lib/types";
import { apiGet, apiPost } from "@/lib/api/client";

interface RoomRow { Id: string | number; Name: string; Active?: boolean; SpecialityId?: string | number; SpecialityName?: string; SpecialityNameAr?: string }
function toRoom(r: RoomRow): Room {
  return {
    id: String(r.Id), name: r.Name, active: r.Active ?? true,
    specialityId: r.SpecialityId != null ? String(r.SpecialityId) : undefined, specialityName: r.SpecialityName || undefined,
    specialityNameAr: r.SpecialityNameAr || undefined,
  };
}

/** GetDoctorRoomList — same list the schedule form's Room dropdown uses.
 *  2026-11-12: confirmed against doctor_schedule_all_room_list_model.dart —
 *  the list sits under `Data.DoctorRoomsList`, not `Data` directly. */
export async function getRooms(params: { searchKey?: string; currentPage: number; numberOfItemsPerPage: number; branchId?: string }): Promise<Room[]> {
  const res = await apiGet<{ DoctorRoomsList?: RoomRow[] }>("/Medical/DoctorRoom/GetDoctorRoomList", {
    SearchKey: params.searchKey, CurrentPage: params.currentPage, NumberOfItemsPerPage: params.numberOfItemsPerPage, BranchID: params.branchId,
  });
  return (res.Data?.DoctorRoomsList ?? []).map(toRoom);
}

/** POST AddDoctorRoom. Body is `{Name}` only in the real app
 *  (docs/DEEP_DIVE_ADMIN_DIALOGS.md §5) — SpecialityId is additive, optional
 *  (some rooms are equipped for a specific specialty, most aren't). New
 *  rooms default active server-side. */
export async function addRoom(name: string, specialityId?: string): Promise<string> {
  const res = await apiPost<unknown>("/Medical/DoctorRoom/AddDoctorRoom", { Name: name, SpecialityId: specialityId });
  return String((res as { ID?: string | number }).ID ?? "");
}

/** POST UpdateDoctorRoom. */
export async function editRoom(id: string, name: string, active: boolean, specialityId?: string): Promise<void> {
  await apiPost("/Medical/DoctorRoom/UpdateDoctorRoom", { Id: id, Name: name, Active: active, SpecialityId: specialityId });
}
