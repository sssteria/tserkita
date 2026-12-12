"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, X, Prohibit } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { fmtDate, fmtRange } from "@/lib/time";
import { purposeLabel } from "@/lib/room-status";
import { cancelReservation, decideReservation } from "@/app/(app)/reservations/actions";
import { ReservationStatusBadge } from "./reservation-status-badge";

export type ReservationItem = {
  id: string;
  room_name: string;
  instructor_name: string;
  starts_at: string;
  ends_at: string;
  purpose: string;
  notes: string | null;
  status: "pending" | "approved" | "rejected" | "cancelled" | "completed";
  decision_reason: string | null;
  canCancel: boolean;
  canDecide: boolean;
};

export function ReservationRow({ r, showInstructor }: { r: ReservationItem; showInstructor: boolean }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<null | "cancel" | "reject" | "approve">(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function run(fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) return setError(res.error ?? "Something went wrong.");
      toast.success(res.message);
      setDialog(null);
      setReason("");
      router.refresh();
    });
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-[var(--shadow-soft)] sm:flex-row sm:items-center">
      <div className="flex w-full items-start gap-4 sm:w-auto sm:flex-1">
        <div className="w-16 shrink-0 rounded-lg bg-glass px-2 py-1.5 text-center">
          <p className="text-[11px] font-medium text-muted-foreground uppercase">{fmtDate(r.starts_at).split(",")[0]}</p>
          <p className="text-sm font-semibold">{fmtDate(r.starts_at).split(", ")[1]}</p>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{r.room_name}</p>
            <ReservationStatusBadge status={r.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {fmtRange(r.starts_at, r.ends_at)} · {purposeLabel(r.purpose)}
            {showInstructor && <> · {r.instructor_name}</>}
          </p>
          {r.notes && <p className="mt-1 text-[13px] text-foreground/80">“{r.notes}”</p>}
          {r.decision_reason && (r.status === "rejected" || r.status === "cancelled") && (
            <p className="mt-1 text-xs text-muted-foreground">Reason: {r.decision_reason}</p>
          )}
        </div>
      </div>
      {(r.canDecide || r.canCancel) && (
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {r.canDecide && (
            <>
              <Button size="sm" onClick={() => setDialog("approve")}>
                <Check /> Approve
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDialog("reject")}>
                <X /> Reject
              </Button>
            </>
          )}
          {r.canCancel && !r.canDecide && (
            <Button size="sm" variant="outline" onClick={() => setDialog("cancel")}>
              <Prohibit /> Cancel
            </Button>
          )}
        </div>
      )}

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog === "approve" ? "Approve reservation?" : dialog === "reject" ? "Reject reservation?" : "Cancel reservation?"}
            </DialogTitle>
            <DialogDescription>
              {r.room_name} · {fmtDate(r.starts_at)}, {fmtRange(r.starts_at, r.ends_at)}
              {showInstructor && ` · ${r.instructor_name}`}
            </DialogDescription>
          </DialogHeader>
          {dialog === "approve" ? (
            <p className="text-sm text-muted-foreground">
              Other pending requests for the same time will be rejected automatically.
            </p>
          ) : (
            <FormField label="Reason (optional)" htmlFor="reason" hint={showInstructor ? "The instructor will see this." : undefined}>
              <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
            </FormField>
          )}
          <FormError message={error} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Back
            </Button>
            <Button
              variant={dialog === "approve" ? "default" : "destructive"}
              disabled={pending}
              onClick={() =>
                run(() =>
                  dialog === "cancel"
                    ? cancelReservation(r.id, reason)
                    : decideReservation(r.id, dialog === "approve", reason),
                )
              }
            >
              {pending && <Spinner />}
              {dialog === "approve" ? "Approve" : dialog === "reject" ? "Reject" : "Cancel reservation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

