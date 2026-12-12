"use client";

import { useRouter } from "next/navigation";
import type { RoomStatusRow } from "@/lib/database.types";
import { asStatus, STATUS_META } from "@/lib/room-status";
import { fmtDuration, fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { StatusPill } from "./status-pill";
import { RoomActions, type ViewerLite } from "./room-actions";
import { useLiveRooms } from "./use-live-rooms";
import { LiveIndicator } from "./live-indicator";

/** Live status panel for one room. */
export function RoomDetailLive({ initialRooms, roomId, viewer }: { initialRooms: RoomStatusRow[]; roomId: string; viewer: ViewerLite }) {
  const router = useRouter();
  const { rooms, live, updatedAt, refresh } = useLiveRooms(initialRooms);
  const room = rooms.find((r) => r.room_id === roomId);
  if (!room) return null;
  const status = asStatus(room.status);
  const onChanged = () => {
    refresh();
    router.refresh();
  };

  return (
    <Card className="overflow-hidden">
      <div className={cn("h-1.5", STATUS_META[status].bar)} />
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-3">
            <StatusPill status={status} className="text-sm" />
            <LiveIndicator live={live} updatedAt={updatedAt} />
          </div>
          {status === "occupied" && (
            <p className="text-[15px]">
              <span className="font-semibold">{room.occupant_name}</span> since {fmtTime(room.occupied_since)} (
              {fmtDuration(room.occupied_since!)}), expected until {fmtTime(room.expected_end_at)}
              {room.is_overdue && <span className="ml-1 font-medium text-destructive">· overdue</span>}
            </p>
          )}
          {(status === "scheduled" || status === "reserved") && (
            <p className="text-[15px]">
              <span className="font-semibold">{room.hold_label}</span> · {room.hold_instructor_name},{" "}
              {fmtTime(room.hold_starts_at)} – {fmtTime(room.hold_ends_at)}
            </p>
          )}
          {status === "available" && (
            <p className="text-[15px]">
              {room.next_starts_at ? `Free until ${fmtTime(room.next_starts_at)}.` : "Free for the rest of the day."}
            </p>
          )}
          {room.next_starts_at && (
            <p className="text-sm text-muted-foreground">
              Next: {room.next_label} · {room.next_instructor_name} at {fmtTime(room.next_starts_at)}
            </p>
          )}
        </div>
        <RoomActions room={room} viewer={viewer} onChanged={onChanged} showDetails={false} size="default" />
      </div>
    </Card>
  );
}
