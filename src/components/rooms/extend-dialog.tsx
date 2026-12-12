"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { fmtTime, localTimeOf, todayLocal, zonedToIso } from "@/lib/time";
import { extendOccupancy } from "@/app/(app)/rooms/actions";

export function ExtendDialog({
  roomName,
  occupancyId,
  currentEnd,
  open,
  onOpenChange,
  onDone,
}: {
  roomName: string;
  occupancyId: string;
  currentEnd: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onDone?: () => void;
}) {
  const [time, setTime] = useState(() => localTimeOf(new Date(Math.max(new Date(currentEnd).getTime(), Date.now()) + 30 * 60000)));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Extend your session in {roomName}</DialogTitle>
          <DialogDescription>Currently expected to end at {fmtTime(currentEnd)}.</DialogDescription>
        </DialogHeader>
        <FormField label="New expected end time" htmlFor="new-end">
          <Input id="new-end" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-40" />
        </FormField>
        <FormError message={error} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const res = await extendOccupancy(occupancyId, zonedToIso(todayLocal(), time));
                if (!res.ok) return setError(res.error);
                toast.success("Session extended.");
                onOpenChange(false);
                onDone?.();
              })
            }
          >
            {pending && <Spinner />} Extend
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
