import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CaretLeft, CaretRight } from "@phosphor-icons/react/dist/ssr";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { RoomDetailLive } from "@/components/rooms/room-detail-live";
import { DayTimeline } from "@/components/rooms/day-timeline";
import { addDays, fmtLongDate, todayLocal, zonedToIso } from "@/lib/time";
import { z } from "zod";

export default async function RoomPage({ params, searchParams }: PageProps<"/rooms/[id]">) {
  const viewer = await requireViewer();
  const { id } = await params;
  const sp = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const dateParam = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayLocal();

  const supabase = await createClient();
  const [{ data: rooms }, { data: day, error: dayError }] = await Promise.all([
    supabase.rpc("get_room_statuses"),
    supabase.rpc("get_room_day", { p_room: id, p_date: dateParam }),
  ]);
  const room = rooms?.find((r) => r.room_id === id);
  if (!room) notFound();

  const isToday = dateParam === todayLocal();
  return (
    <>
      <Link href="/" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Room monitor
      </Link>
      <PageHeader
        title={room.room_name}
        description={`IT Building · ${room.floor_name}${room.room_code ? ` · Code ${room.room_code}` : ""}`}
      />
      <div className="space-y-6">
        <RoomDetailLive
          initialRooms={rooms ?? []}
          roomId={id}
          viewer={{ role: viewer.role, instructorId: viewer.instructor?.id ?? null }}
        />

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">{isToday ? "Today" : "Day view"}</h2>
              <p className="text-sm text-muted-foreground">{fmtLongDate(zonedToIso(dateParam, "12:00"))}</p>
            </div>
            <div className="flex items-center gap-1">
              <Button asChild variant="outline" size="icon-sm" aria-label="Previous day">
                <Link href={`/rooms/${id}?date=${addDays(dateParam, -1)}`}>
                  <CaretLeft />
                </Link>
              </Button>
              {!isToday && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/rooms/${id}`}>Today</Link>
                </Button>
              )}
              <Button asChild variant="outline" size="icon-sm" aria-label="Next day">
                <Link href={`/rooms/${id}?date=${addDays(dateParam, 1)}`}>
                  <CaretRight />
                </Link>
              </Button>
            </div>
          </div>
          {dayError ? (
            <p className="text-sm text-destructive">{dayError.message}</p>
          ) : (
            <DayTimeline items={day ?? []} />
          )}
        </section>
      </div>
    </>
  );
}
