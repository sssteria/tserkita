import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/common/page-header";
import { StudentsManager } from "@/components/admin/students-manager";

export const metadata = { title: "Students" };

export default async function AdminStudentsPage() {
  await requireViewer(["admin"]);
  const supabase = await createClient();
  const [{ data: profiles }, { data: students }, { data: programs }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, is_active, created_at").eq("role", "student").order("full_name"),
    supabase.from("students").select("profile_id, program_id, year_level, programs(code)"),
    supabase.from("programs").select("id, code").order("code"),
  ]);
  const byId = new Map((students ?? []).map((s) => [s.profile_id, s]));
  return (
    <>
      <PageHeader title="Students" description="Student accounts (view-only users). Students sign up with their school email." />
      <StudentsManager
        canReset={!!process.env.SUPABASE_SECRET_KEY}
        programs={programs ?? []}
        students={(profiles ?? []).map((p) => {
          const s = byId.get(p.id);
          return { ...p, program_id: s?.program_id ?? null, program_code: s?.programs?.code ?? null, year_level: s?.year_level ?? null };
        })}
      />
    </>
  );
}
