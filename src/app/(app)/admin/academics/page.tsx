import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/common/page-header";
import { AcademicsManager, type AcademicsData } from "@/components/admin/academics-manager";

export const metadata = { title: "Courses & terms" };

export default async function AcademicsPage() {
  await requireViewer(["admin"]);
  const supabase = await createClient();
  const [departments, programs, courses, sections, years, semesters] = await Promise.all([
    supabase.from("departments").select("id, name").order("name"),
    supabase.from("programs").select("id, code, name, department_id").order("code"),
    supabase.from("courses").select("id, code, title, program_id, is_sample").order("code"),
    supabase.from("sections").select("id, name, program_id, year_level, is_sample").order("name"),
    supabase.from("academic_years").select("id, label, is_sample").order("label", { ascending: false }),
    supabase.from("semesters").select("id, academic_year_id, term, start_date, end_date, is_current, is_sample").order("start_date", { ascending: false }),
  ]);
  const data = {
    departments: departments.data ?? [],
    programs: programs.data ?? [],
    courses: courses.data ?? [],
    sections: sections.data ?? [],
    academic_years: years.data ?? [],
    semesters: semesters.data ?? [],
  } as unknown as AcademicsData;
  return (
    <>
      <PageHeader title="Courses & terms" description="Academic years, semesters, courses, sections, programs, and departments." />
      <AcademicsManager data={data} />
    </>
  );
}
