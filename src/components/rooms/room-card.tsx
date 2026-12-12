"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Warning } from "@phosphor-icons/react/dist/ssr";
import type { RoomStatusRow } from "@/lib/database.types";
import { asStatus, STATUS_META } from "@/lib/room-status";
import { fmtDuration, fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { StatusPill } from "./status-pill";
import { RoomActions, type ViewerLite } from "./room-actions";

export function RoomCard({ room, viewer, onChanged }: { room: RoomStatusRow; viewer: ViewerLite; onChanged?: () => void }) {
  const status = asStatus(room.status);
  const meta = STATUS_META[status];
  const isMine = !!viewer.instructorId && room.occupant_instructor_id === viewer.instructorId;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-[var(--shadow-soft)]",
        isMine && "ring-2 ring-primary/30",
        status === "inactive" && "opacity-70",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", meta.bar)} aria-hidden />
      <div className="flex items-start justify-between gap-2 px-4 pt-3.5 pl-5">
        <Link href={`/rooms/${room.room_id}`} className="min-w-0 outline-none after:absolute after:inset-0 focus-visible:underline">
          <h3 className="truncate text-[17px] leading-tight font-semibold">{room.room_name}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{room.floor_name}</p>
        </Link>
        <StatusPill status={status} />
      </div>

      <div className="min-h-[60px] flex-1 px-4 py-2.5 pl-5 text-[13px]">
        <RoomCardBody room={room} isMine={isMine} />
      </div>

      {room.next_starts_at && status !== "inactive" && (
        <p className="mx-4 ml-5 truncate border-t border-dashed py-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground/80">Next:</span> {room.next_label}
          {room.next_instructor_name ? ` · ${room.next_instructor_name}` : ""} at {fmtTime(room.next_starts_at)}
        </p>
      )}

      <div className="relative z-10 border-t bg-muted/30 px-4 py-2.5 pl-5">
        <RoomActions room={room} viewer={viewer} onChanged={onChanged} showDetails={viewer.role === "student"} />
      </div>
    </motion.article>
  );
}

function RoomCardBody({ room, isMine }: { room: RoomStatusRow; isMine: boolean }) {
  const status = asStatus(room.status);
  if (status === "inactive") return <p className="text-muted-foreground">This room is currently deactivated.</p>;

  if (status === "occupied") {
    return (
      <div className="space-y-1">
        <p className="font-medium">{isMine ? "You are using this room" : room.occupant_name}</p>
        <p className="text-muted-foreground">
          Since {fmtTime(room.occupied_since)} · {fmtDuration(room.occupied_since!)}
          {room.expected_end_at && <> · until ~{fmtTime(room.expected_end_at)}</>}
        </p>
        {room.is_overdue && (
          <p className="inline-flex items-center gap-1 rounded bg-occupied/10 px-1.5 py-0.5 text-xs font-medium text-[#b53a3a]">
            <Warning className="size-3.5" /> Past expected end time
          </p>
        )}
      </div>
    );
  }

  if (status === "scheduled" || status === "reserved") {
    return (
      <div className="space-y-1">
        <p className="font-medium">{room.hold_label}</p>
        <p className="text-muted-foreground">
          {room.hold_instructor_name} · {fmtTime(room.hold_starts_at)} – {fmtTime(room.hold_ends_at)}
        </p>
        {status === "scheduled" && <p className="text-xs text-muted-foreground">Instructor not checked in yet</p>}
      </div>
    );
  }

  // Available
  return (
    <div className="space-y-1">
      <p className="font-medium text-[#1f7d4c]">
        {room.next_starts_at ? `Free until ${fmtTime(room.next_starts_at)}` : "Free for the rest of the day"}
      </p>
      {room.hold_no_show && room.hold_label && (
        <p className="text-xs text-muted-foreground">
          Unconfirmed: {room.hold_label} ({room.hold_instructor_name}) has not checked in.
        </p>
      )}
    </div>
  );
}
