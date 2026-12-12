"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarMinus, ArrowCounterClockwise } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { fmtClock } from "@/lib/time";
import { releaseOccurrence, undoRelease } from "@/app/(app)/schedule/actions";

export function ReleaseClassButton({
  scheduleId,
  label,
  roomName,
  startTime,
  endTime,
  dates,
}: {
  scheduleId: string;
  label: string;
  roomName: string;
  startTime: string;
  endTime: string;
  /** Upcoming meeting dates [{value: YYYY-MM-DD, label}] not already released. */
  dates: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(dates[0]?.value ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <>
      <Button size="sm" variant="outline" disabled={!dates.length} onClick={() => setOpen(true)}>
        <CalendarMinus /> Release a meeting
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Release one class meeting</DialogTitle>
            <DialogDescription>
              {label} in {roomName}, {fmtClock(startTime)} – {fmtClock(endTime)}. Only the date you pick is released; your
              weekly schedule stays the same.
            </DialogDescription>
          </DialogHeader>
          <FormField label="Which date?" htmlFor="rel-date">
            <NativeSelect id="rel-date" value={date} onChange={(e) => setDate(e.target.value)}>
              {dates.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <p className="text-[13px] text-muted-foreground">
            Other instructors will be able to occupy or reserve the room during this time.
          </p>
          <FormError message={error} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={pending || !date}
              onClick={() =>
                start(async () => {
                  setError(null);
                  const res = await releaseOccurrence(scheduleId, date);
                  if (!res.ok) return setError(res.error);
                  toast.success(res.message);
                  setOpen(false);
                  router.refresh();
                })
              }
            >
              {pending && <Spinner />} Release this meeting
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function UndoReleaseButton({ releaseId }: { releaseId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await undoRelease(releaseId);
          if (!res.ok) toast.error(res.error);
          else {
            toast.success(res.message);
            router.refresh();
          }
        })
      }
    >
      {pending ? <Spinner /> : <ArrowCounterClockwise />} Undo
    </Button>
  );
}
