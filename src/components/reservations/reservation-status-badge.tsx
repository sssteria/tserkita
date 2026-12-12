import { Badge } from "@/components/ui/badge";

const MAP = {
  pending: { label: "Pending", variant: "warning" },
  approved: { label: "Confirmed", variant: "info" },
  rejected: { label: "Rejected", variant: "destructive" },
  cancelled: { label: "Cancelled", variant: "muted" },
  completed: { label: "Completed", variant: "success" },
} as const;

export function ReservationStatusBadge({ status }: { status: keyof typeof MAP }) {
  const m = MAP[status];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}
