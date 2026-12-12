"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarPlus, ClockClockwise, DoorOpen, Eye, PencilSimple, SignOut } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import type { RoomStatusRow } from "@/lib/database.types";
import type { Role } from "@/lib/auth";
import { OccupyDialog } from "./occupy-dialog";
import { ReleaseDialog } from "./release-dialog";
import { ExtendDialog } from "./extend-dialog";

export type ViewerLite = { role: Role; instructorId: string | null };

/** Role-aware quick actions for a room (used on cards and on the room page). */
export function RoomActions({
  room,
  viewer,
  onChanged,
  showDetails = true,
  size = "sm",
}: {
  room: RoomStatusRow;
  viewer: ViewerLite;
  onChanged?: () => void;
  showDetails?: boolean;
  size?: "sm" | "default";
}) {
  const [dialog, setDialog] = useState<null | "occupy" | "release" | "extend" | "force">(null);
  const close = (o: boolean) => !o && setDialog(null);
  const detailsBtn = showDetails && (
    <Button asChild variant="ghost" size={size}>
      <Link href={`/rooms/${room.room_id}`}>
        <Eye /> Details
      </Link>
    </Button>
  );

  if (!room.room_is_active) {
    return viewer.role === "admin" ? (
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size={size}>
          <Link href="/admin/rooms">
            <PencilSimple /> Manage
          </Link>
        </Button>
      </div>
    ) : null;
  }

  if (viewer.role === "student") return <div className="flex flex-wrap gap-2">{detailsBtn}</div>;

  if (viewer.role === "admin") {
    return (
      <div className="flex flex-wrap gap-2">
        {room.occupancy_id && (
          <Button variant="outline" size={size} onClick={() => setDialog("force")}>
            <SignOut /> Force release
          </Button>
        )}
        <Button asChild variant="outline" size={size}>
          <Link href="/admin/rooms">
            <PencilSimple /> Manage
          </Link>
        </Button>
        {detailsBtn}
        {room.occupancy_id && (
          <ReleaseDialog
            asAdmin
            roomName={room.room_name}
            occupancyId={room.occupancy_id}
            occupantName={room.occupant_name ?? "The instructor"}
            since={room.occupied_since!}
            open={dialog === "force"}
            onOpenChange={close}
            onDone={onChanged}
          />
        )}
      </div>
    );
  }

  // Instructor
  const me = viewer.instructorId;
  const mine = !!me && room.occupant_instructor_id === me;
  const canOccupy =
    !!me && !room.occupancy_id && (room.status === "available" || room.hold_instructor_id === me);

  return (
    <div className="flex flex-wrap gap-2">
      {mine ? (
        <>
          <Button size={size} onClick={() => setDialog("release")}>
            <SignOut /> Release room
          </Button>
          <Button variant="outline" size={size} onClick={() => setDialog("extend")}>
            <ClockClockwise /> Extend
          </Button>
        </>
      ) : (
        <Button size={size} disabled={!canOccupy} onClick={() => setDialog("occupy")}>
          <DoorOpen /> Occupy
        </Button>
      )}
      <Button asChild variant="outline" size={size}>
        <Link href={`/reservations/new?room=${room.room_id}`}>
          <CalendarPlus /> Reserve
        </Link>
      </Button>
      {detailsBtn}

      {me && dialog === "occupy" && (
        <OccupyDialog room={room} myInstructorId={me} open onOpenChange={close} onDone={onChanged} />
      )}
      {mine && room.occupancy_id && (
        <>
          <ReleaseDialog
            roomName={room.room_name}
            occupancyId={room.occupancy_id}
            occupantName={room.occupant_name ?? ""}
            since={room.occupied_since!}
            open={dialog === "release"}
            onOpenChange={close}
            onDone={onChanged}
          />
          {dialog === "extend" && (
            <ExtendDialog
              roomName={room.room_name}
              occupancyId={room.occupancy_id}
              currentEnd={room.expected_end_at!}
              open
              onOpenChange={close}
              onDone={onChanged}
            />
          )}
        </>
      )}
    </div>
  );
}
