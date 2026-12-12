import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ScheduleItem = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_sample: boolean;
  course: { code: string; title: string } | null;
  section: { name: string } | null;
  room: { id: string; name: string } | null;
  instructor: { id: string; full_name: string } | null;
};

export async function getCurrentSemester() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("semesters")
    .select("id, term, start_date, end_date, is_sample, academic_years(label)")
    .eq("is_current", true)
    .maybeSingle();
  return data;
}

export const termLabel = (t: string) => ({ first: "1st Semester", second: "2nd Semester", summer: "Summer" })[t] ?? t;

export async function getSchedules(filter: { semesterId: string; instructorId?: string; roomId?: string }) {
  const supabase = await createClient();
  let q = supabase
    .from("academic_schedules")
    .select(
      "id, day_of_week, start_time, end_time, is_sample, course:courses(code, title), section:sections(name), room:rooms(id, name), instructor:instructors(id, full_name)",
    )
    .eq("semester_id", filter.semesterId)
    .order("day_of_week")
    .order("start_time");
  if (filter.instructorId) q = q.eq("instructor_id", filter.instructorId);
  if (filter.roomId) q = q.eq("room_id", filter.roomId);
  const { data, error } = await q;
  return { data: (data ?? []) as unknown as ScheduleItem[], error };
}
