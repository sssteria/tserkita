import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/common/page-header";
import { ReservationForm } from "@/components/reservations/reservation-form";

export const metadata = { title: "New reservation" };

export default async function NewReservationPage({ searchParams }: PageProps<"/reservations/new">) {
  const viewer = await requireViewer(["instructor", "admin"]);
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: rooms }, { data: settings }, { data: instructors }] = await Promise.all([
    supabase.from("rooms").select("id, name, sort_order, is_active, floors(name, level)").eq("is_active", true),
    supabase.from("system_settings").select("*").single(),
    viewer.role === "admin"
      ? supabase.from("instructors").select("id, full_name").eq("is_active", true).order("full_name")
      : Promise.resolve({ data: null }),
  ]);

  const roomList = (rooms ?? [])
    .sort((a, b) => (a.floors?.level ?? 0) - (b.floors?.level ?? 0) || a.sort_order - b.sort_order)
    .map((r) => ({ id: r.id, name: r.name, floor: r.floors?.name ?? "" }));

  return (
    <>
      <PageHeader
        title={viewer.role === "admin" ? "Reserve a room for an instructor" : "Reserve a room"}
        description="Reserve a classroom for a specific date and time."
      />
      {settings && (
        <ReservationForm
          rooms={roomList}
          settings={settings}
          instructors={instructors ?? undefined}
          defaultRoomId={typeof sp.room === "string" ? sp.room : undefined}
        />
      )}
    </>
  );
}
