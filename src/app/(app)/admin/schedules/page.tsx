import Link from "next/link";
import { Suspense } from "react";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { termLabel, type ScheduleItem } from "@/lib/queries";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { ScheduleManager } from "@/components/admin/schedule-manager";

export const metadata = { title: "Class schedules" };

export default async function AdminSchedulesPage({ searchParams }: PageProps<"/admin/schedules">) {
  await requireViewer(["admin"]);
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: semesters } = await supabase
    .from("semesters")
    .select("id, term, is_current, academic_years(label)")
    .order("start_date", { ascending: false });

  if (!semesters?.length) {
    return (
      <>
        <PageHeader title="Class schedules" />
        <EmptyState
          title="No semesters yet"
          description="Create an academic year and semester first."
          action={
            <Button asChild>
              <Link href="/admin/academics">Go to Courses & terms</Link>
            </Button>
          }
        />
      </>
    );
  }
  const semesterId =
    (typeof sp.semester === "string" && semesters.find((s) => s.id === sp.semester)?.id) ||
    semesters.find((s) => s.is_current)?.id ||
    semesters[0].id;

  const [{ data: items }, { data: instructors }, { data: courses }, { data: sections }, { data: rooms }] = await Promise.all([
    supabase
      .from("academic_schedules")
      .select(
        "id, day_of_week, start_time, end_time, is_sample, course_id, section_id, course:courses(code, title), section:sections(name), room:rooms(id, name), instructor:instructors(id, full_name)",
      )
      .eq("semester_id", semesterId)
      .order("day_of_week")
      .order("start_time"),
    supabase.from("instructors").select("id, full_name").eq("is_active", true).order("full_name"),
    supabase.from("courses").select("id, code, title").order("code"),
    supabase.from("sections").select("id, name").order("name"),
    supabase.from("rooms").select("id, name, sort_order, floors(level)").eq("is_active", true),
  ]);

  return (
    <>
      <PageHeader title="Class schedules" description="Official room assignments. A scheduled class protects its room, but doesn't count as occupancy." />
      <Suspense>
        <ScheduleManager
          semesterId={semesterId}
          semesters={semesters.map((s) => ({
            id: s.id,
            label: `${termLabel(s.term)} · ${s.academic_years?.label ?? ""}${s.is_current ? " (current)" : ""}`,
          }))}
          items={(items ?? []) as unknown as (ScheduleItem & { course_id: string; section_id: string })[]}
          instructors={(instructors ?? []).map((i) => ({ id: i.id, label: i.full_name }))}
          courses={(courses ?? []).map((c) => ({ id: c.id, label: `${c.code} · ${c.title}` }))}
          sections={(sections ?? []).map((s) => ({ id: s.id, label: s.name }))}
          rooms={(rooms ?? [])
            .sort((a, b) => (a.floors?.level ?? 0) - (b.floors?.level ?? 0) || a.sort_order - b.sort_order)
            .map((r) => ({ id: r.id, label: r.name }))}
        />
      </Suspense>
    </>
  );
}
