"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { fmtDuration, fmtTime } from "@/lib/time";
import { releaseRoom } from "@/app/(app)/rooms/actions";

export function ReleaseDialog({
  roomName,
  occupancyId,
  occupantName,
  since,
  asAdmin,
  open,
  onOpenChange,
  onDone,
}: {
  roomName: string;
  occupancyId: string;
  occupantName: string;
  since: string;
  /** Force-release by the administrator: requires a reason and notifies the instructor. */
  asAdmin?: boolean;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onDone?: () => void;
}) {
  const [pending, start] = useTransition();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{asAdmin ? `Force-release ${roomName}?` : `Release ${roomName}?`}</DialogTitle>
          <DialogDescription>
            {asAdmin
              ? `${occupantName} has been using this room since ${fmtTime(since)} (${fmtDuration(since)}). They will be notified.`
              : `You've been using this room since ${fmtTime(since)} (${fmtDuration(since)}). It will show as available to everyone.`}
          </DialogDescription>
        </DialogHeader>
        {asAdmin && (
          <FormField label="Reason" htmlFor="reason" hint="Recorded in the activity log and sent to the instructor.">
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Instructor forgot to release; room confirmed empty."
              maxLength={300}
            />
          </FormField>
        )}
        <FormError message={error} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep it
          </Button>
          <Button
            variant={asAdmin ? "destructive" : "default"}
            disabled={pending || (asAdmin && reason.trim().length < 3)}
            onClick={() =>
              start(async () => {
                setError(null);
                const res = await releaseRoom(occupancyId, asAdmin ? reason : undefined);
                if (!res.ok) return setError(res.error);
                toast.success(`${roomName} released.`);
                onOpenChange(false);
                onDone?.();
              })
            }
          >
            {pending && <Spinner />} {asAdmin ? "Force release" : "Release room"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
