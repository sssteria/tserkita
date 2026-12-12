import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/common/page-header";
import { InstructorsManager } from "@/components/admin/instructors-manager";

export const metadata = { title: "Instructors" };

export default async function AdminInstructorsPage() {
  await requireViewer(["admin"]);
  const supabase = await createClient();
  const [{ data: instructors }, { data: programs }, { data: courses }] = await Promise.all([
    supabase
      .from("instructors")
      .select("id, full_name, email, photo_url, specialization, is_active, is_sample, profile_id, program_id, programs(code), instructor_courses(course_id)")
      .order("full_name"),
    supabase.from("programs").select("id, code").order("code"),
    supabase.from("courses").select("id, code, title").order("code"),
  ]);
  return (
    <>
      <PageHeader title="Instructors" description="Instructor records, sign-in accounts, and courses handled." />
      <InstructorsManager
        canCreateLogins={!!process.env.SUPABASE_SECRET_KEY}
        programs={programs ?? []}
        courses={courses ?? []}
        instructors={(instructors ?? []).map((i) => ({
          ...i,
          programCode: i.programs?.code ?? null,
          courseIds: (i.instructor_courses ?? []).map((c) => c.course_id),
        }))}
      />
    </>
  );
}
