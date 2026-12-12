import Link from "next/link";
import { CalendarPlus, CalendarX } from "@phosphor-icons/react/dist/ssr";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { ReservationRow, type ReservationItem } from "@/components/reservations/reservation-row";
import { cn } from "@/lib/utils";

export const metadata = { title: "Reservations" };

type Tab = "pending" | "upcoming" | "history";

export default async function ReservationsPage({ searchParams }: PageProps<"/reservations">) {
  const viewer = await requireViewer(["instructor", "admin"]);
  const isAdmin = viewer.role === "admin";
  const sp = await searchParams;
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { count: pendingCount } = isAdmin
    ? await supabase.from("room_reservations").select("id", { count: "exact", head: true }).eq("status", "pending").gt("starts_at", nowIso)
    : { count: 0 };

  const tabs: { key: Tab; label: string }[] = [
    ...(isAdmin ? [{ key: "pending" as Tab, label: `Pending${pendingCount ? ` (${pendingCount})` : ""}` }] : []),
    { key: "upcoming", label: "Upcoming" },
    { key: "history", label: "History" },
  ];
  const requested = sp.tab as Tab | undefined;
  const tab: Tab = tabs.some((t) => t.key === requested)
    ? requested!
    : isAdmin && pendingCount
      ? "pending"
      : "upcoming";

  let q = supabase
    .from("room_reservations")
    .select("id, starts_at, ends_at, purpose, notes, status, decision_reason, instructor_id, rooms(name), instructors(full_name)");
  if (!isAdmin) q = q.eq("instructor_id", viewer.instructor?.id ?? "00000000-0000-0000-0000-000000000000");
  if (tab === "pending") q = q.eq("status", "pending").gt("starts_at", nowIso).order("starts_at");
  else if (tab === "upcoming") q = q.in("status", ["pending", "approved"]).gt("ends_at", nowIso).order("starts_at");
  else q = q.or(`status.in.(rejected,cancelled,completed),ends_at.lte.${nowIso}`).order("starts_at", { ascending: false }).limit(100);
  const { data, error } = await q;

  const now = new Date(nowIso).getTime();
  const items: ReservationItem[] = (data ?? []).map((r) => {
    const active = r.status === "pending" || r.status === "approved";
    const mine = r.instructor_id === viewer.instructor?.id;
    return {
      id: r.id,
      room_name: r.rooms?.name ?? "Room",
      instructor_name: r.instructors?.full_name ?? "",
      starts_at: r.starts_at,
      ends_at: r.ends_at,
      purpose: r.purpose,
      notes: r.notes,
      status: r.status,
      decision_reason: r.decision_reason,
      canCancel: active && ((mine && new Date(r.starts_at).getTime() > now) || (isAdmin && new Date(r.ends_at).getTime() > now)),
      canDecide: isAdmin && r.status === "pending" && new Date(r.starts_at).getTime() > now,
    };
  });

  return (
    <>
      <PageHeader
        title={isAdmin ? "Reservations" : "My reservations"}
        description={isAdmin ? "Review requests and manage all room reservations." : "Rooms you've booked for upcoming activities."}
        actions={
          <Button asChild>
            <Link href="/reservations/new">
              <CalendarPlus /> New reservation
            </Link>
          </Button>
        }
      />
      <nav className="mb-4 inline-flex rounded-lg bg-glass p-[3px]" aria-label="Reservation views">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/reservations?tab=${t.key}`}
            aria-current={t.key === tab ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 text-[13px] font-medium text-muted-foreground",
              t.key === tab && "bg-card text-foreground shadow-sm",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<CalendarX />}
          title={tab === "pending" ? "No pending requests" : tab === "upcoming" ? "No upcoming reservations" : "No past reservations yet"}
          description={tab === "upcoming" ? "Reserve a room for a meeting, make-up class, or other academic activity." : undefined}
        />
      ) : (
        <ul className="space-y-2">
          {items.map((r) => (
            <ReservationRow key={r.id} r={r} showInstructor={isAdmin} />
          ))}
        </ul>
      )}
    </>
  );
}
