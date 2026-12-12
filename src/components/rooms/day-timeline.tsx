import type { RoomDayRow } from "@/lib/database.types";
import { fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const KIND: Record<string, { label: string; bar: string; badge: "warning" | "info" | "destructive" | "muted" | "secondary" }> = {
  class: { label: "Class", bar: "bg-scheduled", badge: "warning" },
  reservation: { label: "Reservation", bar: "bg-reserved", badge: "info" },
  occupancy: { label: "Occupied", bar: "bg-occupied", badge: "destructive" },
  released: { label: "Released", bar: "bg-inactive", badge: "muted" },
  pending: { label: "Pending request", bar: "bg-reserved/40", badge: "secondary" },
};

const STATUS_TEXT: Record<string, string> = {
  checked_in: "Checked in",
  no_show: "Not checked in",
  upcoming: "",
  active: "In progress",
  ended: "Ended",
  force_ended: "Ended by admin",
  released: "Room freed for others",
  pending: "Awaiting approval",
};

export function DayTimeline({ items }: { items: RoomDayRow[] }) {
  if (!items.length) {
    return <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Nothing scheduled, reserved, or recorded for this day.</p>;
  }
  return (
    <ol className="relative space-y-2">
      {items.map((it) => {
        const k = KIND[it.kind] ?? KIND.class;
        const statusText = STATUS_TEXT[it.status] ?? "";
        return (
          <li key={`${it.kind}-${it.ref_id}`} className="flex gap-3 rounded-lg border bg-card p-3">
            <div className="w-20 shrink-0 text-right font-mono text-xs leading-5 text-muted-foreground">
              <div className="text-foreground">{fmtTime(it.starts_at)}</div>
              <div>{fmtTime(it.ends_at)}</div>
            </div>
            <span className={cn("w-1 shrink-0 rounded-full", k.bar)} aria-hidden />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className={cn("text-sm font-medium", it.kind === "released" && "line-through decoration-muted-foreground/60")}>{it.label}</p>
                <Badge variant={k.badge}>{k.label}</Badge>
              </div>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {it.instructor_name}
                {statusText && ` · ${statusText}`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
