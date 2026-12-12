import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getOccupancy } from "@/lib/occupancy";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OccupancyTable } from "@/components/common/occupancy-table";
import { ActiveSessions } from "@/components/admin/active-sessions";
import { cn } from "@/lib/utils";

export const metadata = { title: "Occupancy records" };

export default async function AdminOccupancyPage({ searchParams }: PageProps<"/admin/occupancy">) {
  await requireViewer(["admin"]);
  const sp = await searchParams;
  const roomId = typeof sp.room === "string" ? sp.room : undefined;
  const supabase = await createClient();
  const [{ data: rooms }, { data: roomList }, { rows, error }] = await Promise.all([
    supabase.rpc("get_room_statuses"),
    supabase.from("rooms").select("id, name").order("name"),
    getOccupancy({ roomId, limit: 300 }),
  ]);
  const sessions = (rooms ?? []).filter((r) => r.occupancy_id);
  return (
    <>
      <PageHeader title="Occupancy records" description="Actual room use. Rooms are never released automatically; resolve stale sessions here." />
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>Overdue sessions passed their expected end time and may have been forgotten.</CardDescription>
        </CardHeader>
        <CardContent>
          <ActiveSessions rooms={sessions} />
        </CardContent>
      </Card>
      <div className="mb-3 flex flex-wrap gap-1.5">
        <Link href="/admin/occupancy" className={cn("rounded-full border px-3 py-1 text-xs font-medium", !roomId && "border-primary bg-glass text-primary")}>
          All rooms
        </Link>
        {(roomList ?? []).map((r) => (
          <Link
            key={r.id}
            href={`/admin/occupancy?room=${r.id}`}
            className={cn("rounded-full border bg-card px-3 py-1 text-xs font-medium", roomId === r.id && "border-primary bg-glass text-primary")}
          >
            {r.name}
          </Link>
        ))}
      </div>
      {error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No occupancy records yet.</p>
      ) : (
        <OccupancyTable rows={rows} showInstructor />
      )}
    </>
  );
}
