import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/common/page-header";
import { RoomBoard } from "@/components/rooms/room-board";
import { FormError } from "@/components/common/form-field";
import { fmtLongDate } from "@/lib/time";

export const metadata = { title: "Room monitor" };

export default async function RoomMonitorPage() {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const { data: rooms, error } = await supabase.rpc("get_room_statuses");

  return (
    <>
      <PageHeader
        title="IT Building · Room monitor"
        description={`${fmtLongDate(new Date())} · statuses update live`}
      />
      {error ? (
        <FormError message={`Couldn't load rooms: ${error.message}`} />
      ) : (
        <RoomBoard
          initialRooms={rooms ?? []}
          viewer={{ role: viewer.role, instructorId: viewer.instructor?.id ?? null }}
        />
      )}
    </>
  );
}
