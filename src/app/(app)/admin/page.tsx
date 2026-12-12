import Link from "next/link";
import { ArrowRight, Warning } from "@phosphor-icons/react/dist/ssr";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { describeAction, getActivity } from "@/lib/activity";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/admin/stat-card";
import { ActivityList } from "@/components/admin/activity-list";
import { ActiveSessions } from "@/components/admin/active-sessions";
import { ReservationRow } from "@/components/reservations/reservation-row";
import { addDays, fmtDate, fmtLongDate, fmtRange, todayLocal, zonedToIso } from "@/lib/time";
import { STATUS_META } from "@/lib/room-status";
import { purposeLabel } from "@/lib/room-status";

export const metadata = { title: "Admin overview" };

export default async function AdminOverviewPage() {
  await requireViewer(["admin"]);
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const today = todayLocal();
  const weekEnd = zonedToIso(addDays(today, 7), "00:00");

  const [{ data: rooms }, { data: pending }, { data: upcoming }, { data: activity }, { count: sampleCount }] = await Promise.all([
    supabase.rpc("get_room_statuses"),
    supabase
      .from("room_reservations")
      .select("id, starts_at, ends_at, purpose, notes, status, decision_reason, rooms(name), instructors(full_name)")
      .eq("status", "pending")
      .gt("starts_at", nowIso)
      .order("starts_at")
      .limit(5),
    supabase
      .from("room_reservations")
      .select("id, starts_at, ends_at, purpose, rooms(name), instructors(full_name)")
      .eq("status", "approved")
      .gt("ends_at", nowIso)
      .lt("starts_at", weekEnd)
      .order("starts_at")
      .limit(8),
    getActivity({ limit: 10 }),
    supabase.from("instructors").select("id", { count: "exact", head: true }).eq("is_sample", true),
  ]);

  const active = (rooms ?? []).filter((r) => r.room_is_active);
  const count = (s: string) => active.filter((r) => r.status === s).length;
  const sessions = active.filter((r) => r.occupancy_id);

  return (
    <>
      <PageHeader title="Overview" description={fmtLongDate(new Date())} />

      {!!sampleCount && (
        <div className="mb-5 flex flex-col gap-2 rounded-xl border border-scheduled/30 bg-scheduled/8 px-4 py-3 text-sm sm:flex-row sm:items-center">
          <Warning className="size-5 shrink-0 text-scheduled" />
          <p className="flex-1">
            The system still contains <b>sample data</b> (instructors, courses, and schedules marked “Sample”). Replace it with
            real records before going live.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/settings">Manage</Link>
          </Button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Classrooms" value={active.length} hint={`${(rooms?.length ?? 0) - active.length} inactive`} />
        <StatCard label="Occupied" value={count("occupied")} dot={STATUS_META.occupied.dot} />
        <StatCard label="Available" value={count("available")} dot={STATUS_META.available.dot} />
        <StatCard label="Scheduled" value={count("scheduled")} dot={STATUS_META.scheduled.dot} />
        <StatCard label="Reserved" value={count("reserved")} dot={STATUS_META.reserved.dot} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Active occupancy sessions</CardTitle>
              <CardDescription>Rooms currently marked occupied. Overdue sessions may have been forgotten.</CardDescription>
            </CardHeader>
            <CardContent>
              <ActiveSessions rooms={sessions} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  Pending requests {!!pending?.length && <Badge variant="warning">{pending.length}</Badge>}
                </CardTitle>
                <CardDescription>Reservations waiting for approval.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/reservations?tab=pending">
                  All <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {!pending?.length ? (
                <p className="text-sm text-muted-foreground">No pending requests.</p>
              ) : (
                <ul className="space-y-2">
                  {pending.map((r) => (
                    <ReservationRow
                      key={r.id}
                      showInstructor
                      r={{
                        id: r.id,
                        room_name: r.rooms?.name ?? "",
                        instructor_name: r.instructors?.full_name ?? "",
                        starts_at: r.starts_at,
                        ends_at: r.ends_at,
                        purpose: r.purpose,
                        notes: r.notes,
                        status: r.status,
                        decision_reason: r.decision_reason,
                        canCancel: true,
                        canDecide: true,
                      }}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upcoming reservations (7 days)</CardTitle>
            </CardHeader>
            <CardContent>
              {!upcoming?.length ? (
                <p className="text-sm text-muted-foreground">No confirmed reservations in the next 7 days.</p>
              ) : (
                <ul className="divide-y">
                  {upcoming.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-3 py-2 text-sm">
                      <span className="w-24 font-medium">{fmtDate(r.starts_at)}</span>
                      <span className="w-36 font-mono text-[13px] text-muted-foreground">{fmtRange(r.starts_at, r.ends_at)}</span>
                      <span className="font-medium">{r.rooms?.name}</span>
                      <span className="text-muted-foreground">
                        · {r.instructors?.full_name} · {purposeLabel(r.purpose)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent activity</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/logs">
                Full log <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ActivityList
              items={(activity ?? []).map((a) => ({
                id: a.id,
                who: a.profiles?.full_name ?? "System",
                what: describeAction(a.action, a.details as Record<string, unknown>),
                when: a.created_at,
              }))}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
