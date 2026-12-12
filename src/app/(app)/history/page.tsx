import { ClockCounterClockwise } from "@phosphor-icons/react/dist/ssr";
import { requireViewer } from "@/lib/auth";
import { getOccupancy } from "@/lib/occupancy";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { OccupancyTable } from "@/components/common/occupancy-table";

export const metadata = { title: "Occupancy history" };

export default async function HistoryPage() {
  const viewer = await requireViewer(["instructor"]);
  const { rows, error } = await getOccupancy({ instructorId: viewer.instructor?.id, limit: 200 });
  return (
    <>
      <PageHeader title="Occupancy history" description="Every time you occupied and released a room (latest 200)." />
      {error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : rows.length === 0 ? (
        <EmptyState icon={<ClockCounterClockwise />} title="No sessions yet" description="When you occupy a room, it will be recorded here." />
      ) : (
        <OccupancyTable rows={rows} />
      )}
    </>
  );
}
