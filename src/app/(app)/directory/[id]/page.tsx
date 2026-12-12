import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ArrowLeft, EnvelopeSimple, GraduationCap, Sparkle } from "@phosphor-icons/react/dist/ssr";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDirectory } from "@/lib/directory";
import { getCurrentSemester, getSchedules, termLabel } from "@/lib/queries";
import { Avatar } from "@/components/common/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { WeeklySchedule } from "@/components/schedule/weekly-schedule";
import { ConsultationList } from "@/components/directory/consultation-list";

export default async function InstructorProfilePage({ params }: PageProps<"/directory/[id]">) {
  const viewer = await requireViewer();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { rows } = await getDirectory({ id, includeInactive: viewer.role === "admin" });
  const p = rows[0];
  if (!p) notFound();

  const supabase = await createClient();
  const semester = await getCurrentSemester();
  const [{ data: consult }, schedules] = await Promise.all([
    supabase.from("consultation_hours").select("id, day_of_week, start_time, end_time, location, notes").eq("instructor_id", id).order("day_of_week").order("start_time"),
    semester ? getSchedules({ semesterId: semester.id, instructorId: id }) : Promise.resolve({ data: [] }),
  ]);

  return (
    <>
      <Link href="/directory" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Directory
      </Link>
      <Card className="mb-6 p-5 lg:mr-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={p.full_name} src={p.photo_url} size="xl" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold">{p.full_name}</h1>
              {p.is_sample && <Badge variant="muted">Sample data</Badge>}
              {!p.is_active && <Badge variant="destructive">Inactive</Badge>}
            </div>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {p.program && (
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="size-4" /> {p.program.name}
                  {p.program.department && ` · ${p.program.department}`}
                </span>
              )}
              {p.specialization && (
                <span className="inline-flex items-center gap-1.5">
                  <Sparkle className="size-4" /> {p.specialization}
                </span>
              )}
              <a href={`mailto:${p.email}`} className="inline-flex items-center gap-1.5 text-primary hover:underline">
                <EnvelopeSimple className="size-4" /> {p.email}
              </a>
            </p>
            {p.courses.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {p.courses.map((c) => (
                  <Badge key={c.code} variant="secondary" title={c.title}>
                    {c.code} · {c.title}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="space-y-3">
          <div>
            <h2 className="font-semibold">Class schedule</h2>
            {semester && (
              <p className="text-sm text-muted-foreground">
                {termLabel(semester.term)} · A.Y. {semester.academic_years?.label}
              </p>
            )}
          </div>
          <WeeklySchedule items={schedules.data} />
        </section>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Consultation hours</CardTitle>
            <CardDescription>When you can visit for academic consultation.</CardDescription>
          </CardHeader>
          <CardContent>
            <ConsultationList items={consult ?? []} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
