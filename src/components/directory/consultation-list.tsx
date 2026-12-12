import { dayName, fmtClock } from "@/lib/time";

export type Consultation = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  location: string | null;
  notes: string | null;
};

export function ConsultationList({ items, empty = "No consultation hours posted yet." }: { items: Consultation[]; empty?: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y">
      {items.map((c) => (
        <li key={c.id} className="py-2.5 first:pt-0 last:pb-0">
          <p className="text-sm font-medium">
            {dayName(c.day_of_week)} · {fmtClock(c.start_time)} – {fmtClock(c.end_time)}
          </p>
          {(c.location || c.notes) && (
            <p className="text-[13px] text-muted-foreground">
              {c.location}
              {c.location && c.notes && " · "}
              {c.notes}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
