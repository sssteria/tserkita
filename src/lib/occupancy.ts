import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { OccupancyRecord } from "@/components/common/occupancy-table";
import { purposeLabel } from "@/lib/room-status";

export async function getOccupancy(opts: { instructorId?: string; roomId?: string; status?: string; limit?: number }) {
  const supabase = await createClient();
  let q = supabase
    .from("room_occupancy")
    .select(
      "id, started_at, expected_end_at, ended_at, status, end_reason, rooms(name), instructors(full_name), academic_schedules(courses(code), sections(name)), room_reservations(purpose)",
    )
    .order("started_at", { ascending: false })
    .limit(opts.limit ?? 100);
  if (opts.instructorId) q = q.eq("instructor_id", opts.instructorId);
  if (opts.roomId) q = q.eq("room_id", opts.roomId);
  if (opts.status) q = q.eq("status", opts.status as "active");
  const { data, error } = await q;
  const rows: OccupancyRecord[] = (data ?? []).map((o) => ({
    id: o.id,
    room_name: o.rooms?.name ?? "",
    instructor_name: o.instructors?.full_name ?? "",
    started_at: o.started_at,
    expected_end_at: o.expected_end_at,
    ended_at: o.ended_at,
    status: o.status,
    end_reason: o.end_reason,
    linked: o.academic_schedules
      ? `${o.academic_schedules.courses?.code} · ${o.academic_schedules.sections?.name}`
      : o.room_reservations
        ? `Reservation · ${purposeLabel(o.room_reservations.purpose)}`
        : null,
  }));
  return { rows, error };
}
