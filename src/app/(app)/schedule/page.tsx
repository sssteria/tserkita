import { CalendarBlank } from "@phosphor-icons/react/dist/ssr";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSemester, getSchedules, termLabel } from "@/lib/queries";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { WeeklySchedule } from "@/components/schedule/weekly-schedule";
import { ReleaseClassButton, UndoReleaseButton } from "@/components/schedule/release-button";
import { addDays, fmtDate, fmtRange, isoDow, nowLocalTime, todayLocal, zonedToIso } from "@/lib/time";

export const metadata = { title: "My schedule" };

export default async function MySchedulePage() {
  const viewer = await requireViewer(["instructor"]);
  const semester = await getCurrentSemester();
  if (!semester || !viewer.instructor) {
    return (
      <>
        <PageHeader title="My schedule" />
        <EmptyState icon={<CalendarBlank />} title="No current semester" description="The administrator hasn't set the current semester yet." />
      </>
    );
  }
  const supabase = await createClient();
  const [{ data: classes }, { data: releases }] = await Promise.all([
    getSchedules({ semesterId: semester.id, instructorId: viewer.instructor.id }),
    supabase
      .from("schedule_releases")
      .select("id, schedule_id, occurrence_date, starts_at, ends_at, rooms(name), academic_schedules(courses(code), sections(name))")
      .eq("instructor_id", viewer.instructor.id)
      .eq("status", "released")
      .gt("ends_at", new Date().toISOString())
      .order("starts_at"),
  ]);

  const released = new Set((releases ?? []).map((r) => `${r.schedule_id}:${r.occurrence_date}`));
  const today = todayLocal();
  const nowTime = nowLocalTime();
  const horizonEnd = semester.end_date < addDays(today, 28) ? semester.end_date : addDays(today, 28);

  function upcomingDates(scheduleId: string, dow: number, endTime: string) {
    const out: { value: string; label: string }[] = [];
    for (let d = today; d <= horizonEnd; d = addDays(d, 1)) {
      if (isoDow(d) !== dow || d < semester!.start_date) continue;
      if (d === today && endTime.slice(0, 5) <= nowTime) continue;
      if (released.has(`${scheduleId}:${d}`)) continue;
      out.push({ value: d, label: fmtDate(zonedToIso(d, "12:00")) + (d === today ? " (today)" : "") });
    }
    return out;
  }

  return (
    <>
      <PageHeader
        title="My schedule"
        description={`${termLabel(semester.term)} · A.Y. ${semester.academic_years?.label ?? ""}${semester.is_sample ? " · sample data" : ""}`}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section>
          <WeeklySchedule
            items={classes}
            emptyText="You have no official classes this semester."
            renderAction={(c) => (
              <ReleaseClassButton
                scheduleId={c.id}
                label={`${c.course?.code} · ${c.section?.name}`}
                roomName={c.room?.name ?? ""}
                startTime={c.start_time}
                endTime={c.end_time}
                dates={upcomingDates(c.id, c.day_of_week, c.end_time)}
              />
            )}
          />
        </section>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Released meetings</CardTitle>
            <CardDescription>Class meetings you won&apos;t hold. The room is open to others during these times.</CardDescription>
          </CardHeader>
          <CardContent>
            {!releases?.length ? (
              <p className="text-sm text-muted-foreground">None right now.</p>
            ) : (
              <ul className="divide-y">
                {releases.map((r) => (
                  <li key={r.id} className="flex items-center gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {r.academic_schedules?.courses?.code} · {r.academic_schedules?.sections?.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {fmtDate(r.starts_at)} · {fmtRange(r.starts_at, r.ends_at)} · {r.rooms?.name}
                      </p>
                    </div>
                    <UndoReleaseButton releaseId={r.id} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
