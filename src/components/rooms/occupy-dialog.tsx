"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { DoorOpen, Info } from "@phosphor-icons/react/dist/ssr";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { fmtTime, localTimeOf, todayLocal, zonedToIso } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { RoomStatusRow } from "@/lib/database.types";
import { occupyRoom } from "@/app/(app)/rooms/actions";

const DURATIONS = [30, 60, 90, 120, 180];

function roundUp5(d: Date) {
  const ms = 5 * 60 * 1000;
  return new Date(Math.ceil(d.getTime() / ms) * ms);
}

export function OccupyDialog({
  room,
  myInstructorId,
  open,
  onOpenChange,
  onDone,
}: {
  room: RoomStatusRow;
  myInstructorId: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onDone?: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const ownHold = room.hold_instructor_id === myInstructorId && room.hold_ends_at ? room : null;
  const ownNext =
    !ownHold && room.next_instructor_id === myInstructorId && room.next_starts_at ? room : null;
  // The session must end before someone else's class/reservation starts.
  const limit =
    room.next_starts_at && room.next_instructor_id !== myInstructorId ? new Date(room.next_starts_at) : null;

  const options = useMemo(() => {
    const now = new Date();
    const opts: { key: string; label: string; end: Date }[] = [];
    if (ownHold?.hold_ends_at)
      opts.push({ key: "class", label: `Until my ${ownHold.hold_kind === "class" ? "class" : "reservation"} ends`, end: new Date(ownHold.hold_ends_at) });
    if (ownNext?.next_ends_at)
      opts.push({ key: "next", label: `Through my ${ownNext.next_kind === "class" ? "class" : "reservation"}`, end: new Date(ownNext.next_ends_at) });
    for (const m of DURATIONS) {
      const end = roundUp5(new Date(now.getTime() + m * 60000));
      if (limit && end > limit) continue;
      opts.push({ key: String(m), label: m < 60 ? `${m} min` : `${m / 60} hr${m > 60 ? "s" : ""}`, end });
    }
    return opts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const [choice, setChoice] = useState<string>(options[0]?.key ?? "custom");
  const [custom, setCustom] = useState(() => localTimeOf(roundUp5(new Date(Date.now() + 60 * 60000))));

  const selectedEnd =
    choice === "custom" ? new Date(zonedToIso(todayLocal(), custom)) : options.find((o) => o.key === choice)?.end;

  function submit() {
    if (!selectedEnd) return;
    setError(null);
    start(async () => {
      const res = await occupyRoom(room.room_id, selectedEnd.toISOString());
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(`${room.room_name} is now marked occupied.`);
      onOpenChange(false);
      onDone?.();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DoorOpen className="size-5 text-primary" /> Occupy {room.room_name}
          </DialogTitle>
          <DialogDescription>
            Everyone will see this room as occupied by you until you release it.
          </DialogDescription>
        </DialogHeader>

        {room.hold_no_show && room.hold_instructor_id !== myInstructorId && (
          <p className="flex gap-2 rounded-lg bg-scheduled/10 px-3 py-2 text-[13px] text-[#8f5c17]">
            <Info className="mt-0.5 size-4 shrink-0" />
            {room.hold_instructor_name} has not checked in for {room.hold_label}. Faculty policy allows walk-ins.
          </p>
        )}

        <div className="grid gap-2">
          <Label>How long will you use the room?</Label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {options.map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => setChoice(o.key)}
                aria-pressed={choice === o.key}
                className={cn(
                  "rounded-lg border bg-card px-3 py-2 text-left text-sm transition-colors hover:bg-glass",
                  choice === o.key && "border-primary bg-glass ring-2 ring-primary/20",
                )}
              >
                <span className="block font-medium">{o.label}</span>
                <span className="block text-xs text-muted-foreground">until {fmtTime(o.end)}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setChoice("custom")}
              aria-pressed={choice === "custom"}
              className={cn(
                "rounded-lg border bg-card px-3 py-2 text-left text-sm transition-colors hover:bg-glass",
                choice === "custom" && "border-primary bg-glass ring-2 ring-primary/20",
              )}
            >
              <span className="block font-medium">Custom</span>
              <span className="block text-xs text-muted-foreground">pick an end time</span>
            </button>
          </div>
          {choice === "custom" && (
            <div className="mt-1 grid gap-1.5">
              <Label htmlFor="custom-end">Expected end time</Label>
              <Input id="custom-end" type="time" value={custom} onChange={(e) => setCustom(e.target.value)} className="w-40" />
            </div>
          )}
          {limit && (
            <p className="text-xs text-muted-foreground">
              {room.next_instructor_name} has {room.next_label} at {fmtTime(limit)}. Release the room before then.
            </p>
          )}
        </div>

        <FormError message={error} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={pending || !selectedEnd}>
            {pending && <Spinner />} Confirm — occupy room
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
