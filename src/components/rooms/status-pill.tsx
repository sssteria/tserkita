import { STATUS_META, type RoomStatus } from "@/lib/room-status";
import { cn } from "@/lib/utils";

export function StatusPill({ status, className }: { status: RoomStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold", meta.pill, className)}>
      <span className={cn("size-1.5 rounded-full", meta.dot, status === "occupied" && "animate-pulse")} />
      {meta.label}
    </span>
  );
}
