import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtDate, fmtDuration, fmtTime } from "@/lib/time";

export type OccupancyRecord = {
  id: string;
  room_name: string;
  instructor_name?: string;
  started_at: string;
  expected_end_at: string;
  ended_at: string | null;
  status: "active" | "ended" | "force_ended";
  end_reason: string | null;
  linked: string | null;
};

const STATUS = {
  active: <Badge variant="destructive">In use</Badge>,
  ended: <Badge variant="muted">Released</Badge>,
  force_ended: <Badge variant="warning">Ended by admin</Badge>,
};

export function OccupancyTable({ rows, showInstructor }: { rows: OccupancyRecord[]; showInstructor?: boolean }) {
  return (
    <div className="rounded-xl border bg-card shadow-[var(--shadow-soft)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Room</TableHead>
            {showInstructor && <TableHead>Instructor</TableHead>}
            <TableHead>Time</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>For</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="whitespace-nowrap">{fmtDate(r.started_at)}</TableCell>
              <TableCell className="font-medium whitespace-nowrap">{r.room_name}</TableCell>
              {showInstructor && <TableCell className="whitespace-nowrap">{r.instructor_name}</TableCell>}
              <TableCell className="font-mono text-[13px] whitespace-nowrap">
                {fmtTime(r.started_at)} – {r.ended_at ? fmtTime(r.ended_at) : "now"}
              </TableCell>
              <TableCell className="whitespace-nowrap">{fmtDuration(r.started_at, r.ended_at ?? new Date())}</TableCell>
              <TableCell className="text-muted-foreground">{r.linked ?? "Walk-in"}</TableCell>
              <TableCell>
                {STATUS[r.status]}
                {r.end_reason && <p className="mt-0.5 max-w-56 text-xs text-muted-foreground">{r.end_reason}</p>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
