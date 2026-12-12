import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { DirectoryEntry } from "@/components/directory/directory-list";

/** Instructors with program/department and the courses they handle (assigned + currently scheduled). */
export async function getDirectory(opts: { id?: string; includeInactive?: boolean } = {}) {
  const supabase = await createClient();
  let q = supabase
    .from("instructors")
    .select(
      "id, full_name, email, photo_url, specialization, is_active, is_sample, profile_id, program_id, programs(code, name, departments(name)), instructor_courses(courses(code, title))",
    )
    .order("full_name");
  if (opts.id) q = q.eq("id", opts.id);
  if (!opts.includeInactive) q = q.eq("is_active", true);
  const [{ data, error }, { data: scheduled }] = await Promise.all([
    q,
    supabase
      .from("academic_schedules")
      .select("instructor_id, courses(code, title), semesters!inner(is_current)")
      .eq("semesters.is_current", true),
  ]);

  const byInstructor = new Map<string, Map<string, string>>();
  for (const s of scheduled ?? []) {
    if (!s.courses) continue;
    const m = byInstructor.get(s.instructor_id) ?? new Map();
    m.set(s.courses.code, s.courses.title);
    byInstructor.set(s.instructor_id, m);
  }

  const rows = (data ?? []).map((i) => {
    const courses = new Map(byInstructor.get(i.id) ?? []);
    for (const ic of i.instructor_courses ?? []) if (ic.courses) courses.set(ic.courses.code, ic.courses.title);
    const entry: DirectoryEntry & {
      email: string;
      is_active: boolean;
      profile_id: string | null;
      program_id: string | null;
    } = {
      id: i.id,
      full_name: i.full_name,
      email: i.email,
      photo_url: i.photo_url,
      specialization: i.specialization,
      is_active: i.is_active,
      is_sample: i.is_sample,
      profile_id: i.profile_id,
      program_id: i.program_id,
      program: i.programs ? { code: i.programs.code, name: i.programs.name, department: i.programs.departments?.name ?? null } : null,
      courses: [...courses.entries()].sort().map(([code, title]) => ({ code, title })),
    };
    return entry;
  });
  return { rows, error };
}
