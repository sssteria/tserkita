import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/common/page-header";
import { RoomsManager } from "@/components/admin/rooms-manager";

export const metadata = { title: "Rooms" };

export default async function AdminRoomsPage() {
  await requireViewer(["admin"]);
  const supabase = await createClient();
  const [{ data: rooms }, { data: floors }] = await Promise.all([
    supabase.from("rooms").select("id, name, code, sort_order, is_active, floor_id, floors(name, level)"),
    supabase.from("floors").select("id, name, level").order("level"),
  ]);
  const list = (rooms ?? [])
    .map((r) => ({ ...r, floor_name: r.floors?.name ?? "", floor_level: r.floors?.level ?? 0 }))
    .sort((a, b) => a.floor_level - b.floor_level || a.sort_order - b.sort_order);
  return (
    <>
      <PageHeader title="Rooms" description="IT Building classrooms. Every room keeps a permanent ID, so renaming never breaks records." />
      <RoomsManager rooms={list} floors={floors ?? []} />
    </>
  );
}
