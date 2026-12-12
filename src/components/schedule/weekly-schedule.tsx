import { dayName, fmtClock } from "@/lib/time";
import type { ScheduleItem } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";

/** Read-only weekly list of classes grouped by day. `renderAction` adds per-class controls. */
export function WeeklySchedule({
  items,
  showInstructor = false,
  renderAction,
  emptyText = "No classes scheduled this semester.",
}: {
  items: ScheduleItem[];
  showInstructor?: boolean;
  renderAction?: (item: ScheduleItem) => React.ReactNode;
  emptyText?: string;
}) {
  if (!items.length) return <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{emptyText}</p>;
  const days = [...new Set(items.map((i) => i.day_of_week))].sort();
  return (
    <div className="space-y-4">
      {days.map((d) => (
        <div key={d}>
          <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{dayName(d)}</h3>
          <ul className="divide-y rounded-xl border bg-card">
            {items
              .filter((i) => i.day_of_week === d)
              .map((i) => (
                <li key={i.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                  <span className="w-36 shrink-0 font-mono text-[13px] text-muted-foreground">
                    {fmtClock(i.start_time)} – {fmtClock(i.end_time)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {i.course?.code} · {i.section?.name}
                      {i.is_sample && (
                        <Badge variant="muted" className="ml-2 align-middle">
                          Sample
                        </Badge>
                      )}
                    </p>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {i.course?.title} · {i.room?.name}
                      {showInstructor && i.instructor && ` · ${i.instructor.full_name}`}
                    </p>
                  </div>
                  {renderAction?.(i)}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
