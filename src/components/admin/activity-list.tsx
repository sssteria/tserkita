import { fmtDateTime } from "@/lib/time";

export type ActivityItem = { id: number; who: string; what: string; when: string; detail?: string };

export function ActivityList({ items }: { items: ActivityItem[] }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">No activity recorded yet.</p>;
  return (
    <ol className="space-y-3">
      {items.map((a) => (
        <li key={a.id} className="flex gap-3">
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-secondary" />
          <div className="min-w-0">
            <p className="text-sm">
              <span className="font-medium">{a.who}</span> <span className="text-muted-foreground">·</span> {a.what}
            </p>
            {a.detail && <p className="truncate text-xs text-muted-foreground">{a.detail}</p>}
            <p className="text-[11px] text-muted-foreground">{fmtDateTime(a.when)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
