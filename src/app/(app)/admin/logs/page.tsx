import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { describeAction, getActivity } from "@/lib/activity";
import { PageHeader } from "@/components/common/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fmtDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = { title: "Activity log" };

const FILTERS = [
  { key: "", label: "All" },
  { key: "room.", label: "Occupancy" },
  { key: "reservation.", label: "Reservations" },
  { key: "schedule", label: "Schedules" },
  { key: "rooms.", label: "Room changes" },
  { key: "instructors.", label: "Instructors" },
  { key: "account.", label: "Accounts" },
  { key: "auth.", label: "Sign-ins" },
];

export default async function ActivityLogPage({ searchParams }: PageProps<"/admin/logs">) {
  await requireViewer(["admin"]);
  const sp = await searchParams;
  const action = typeof sp.action === "string" ? sp.action : "";
  const before = typeof sp.before === "string" ? sp.before : undefined;
  const { data, error } = await getActivity({ limit: 50, action: action || undefined, before });
  const rows = data ?? [];
  const qs = (extra: Record<string, string>) => "?" + new URLSearchParams({ ...(action ? { action } : {}), ...extra }).toString();

  return (
    <>
      <PageHeader title="Activity log" description="Who did what, and when. Visible only to the administrator." />
      <div className="mb-3 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key ? `/admin/logs?action=${encodeURIComponent(f.key)}` : "/admin/logs"}
            className={cn("rounded-full border bg-card px-3 py-1 text-xs font-medium", action === f.key && "border-primary bg-glass text-primary")}
          >
            {f.label}
          </Link>
        ))}
      </div>
      {error && <p className="text-sm text-destructive">{error.message}</p>}
      <div className="rounded-xl border bg-card shadow-[var(--shadow-soft)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Record</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  No entries.
                </TableCell>
              </TableRow>
            )}
            {rows.map((a) => {
              const details = a.details as Record<string, unknown>;
              const reason = typeof details.reason === "string" && details.reason ? details.reason : null;
              return (
                <TableRow key={a.id}>
                  <TableCell className="text-[13px] whitespace-nowrap text-muted-foreground">{fmtDateTime(a.created_at)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {a.profiles?.full_name ?? "System"}
                    {a.profiles?.role && (
                      <Badge variant="muted" className="ml-2 capitalize">
                        {a.profiles.role}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {describeAction(a.action, details)}
                    {reason && <p className="text-xs text-muted-foreground">Reason: {reason}</p>}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{a.entity_type}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {rows.length === 50 && (
        <div className="mt-4 flex justify-center">
          <Button asChild variant="outline">
            <Link href={`/admin/logs${qs({ before: rows[rows.length - 1].created_at })}`}>Older entries</Link>
          </Button>
        </div>
      )}
    </>
  );
}
