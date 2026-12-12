"use client";

import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import type { RoomStatusRow } from "@/lib/database.types";
import { asStatus, STATUS_META, type RoomStatus } from "@/lib/room-status";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/common/page-header";
import { RoomCard } from "./room-card";
import { LiveIndicator } from "./live-indicator";
import { useLiveRooms } from "./use-live-rooms";
import { RoomActions, type ViewerLite } from "./room-actions";
import { fmtTime } from "@/lib/time";

const FILTERS: RoomStatus[] = ["available", "occupied", "scheduled", "reserved"];

export function RoomBoard({ initialRooms, viewer }: { initialRooms: RoomStatusRow[]; viewer: ViewerLite }) {
  const { rooms, live, updatedAt, refresh } = useLiveRooms(initialRooms);
  const [floor, setFloor] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<RoomStatus | null>(null);

  const floors = useMemo(() => {
    const map = new Map<number, string>();
    rooms.forEach((r) => map.set(r.floor_level, r.floor_name));
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [rooms]);

  const counts = useMemo(() => {
    const c: Record<RoomStatus, number> = { available: 0, occupied: 0, scheduled: 0, reserved: 0, inactive: 0 };
    rooms.forEach((r) => c[asStatus(r.status)]++);
    return c;
  }, [rooms]);

  const q = query.trim().toLowerCase();
  const visible = rooms.filter((r) => {
    if (floor !== "all" && String(r.floor_level) !== floor) return false;
    if (statusFilter && asStatus(r.status) !== statusFilter) return false;
    if (!q) return true;
    return [r.room_name, r.room_code, r.occupant_name, r.hold_label, r.hold_instructor_name, r.next_instructor_name]
      .filter(Boolean)
      .some((v) => v!.toLowerCase().includes(q));
  });

  const myRoom = viewer.instructorId ? rooms.find((r) => r.occupant_instructor_id === viewer.instructorId) : undefined;
  const shownFloors = floors.filter(([level]) => floor === "all" || String(level) === floor);

  return (
    <div className="space-y-5">
      {myRoom && (
        <div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary px-4 py-3 text-primary-foreground shadow-[var(--shadow-soft)] sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-xs font-medium text-white/70">Your active session</p>
            <p className="font-semibold">
              {myRoom.room_name} · since {fmtTime(myRoom.occupied_since)}
              {myRoom.expected_end_at && <span className="font-normal text-white/80"> · until ~{fmtTime(myRoom.expected_end_at)}</span>}
            </p>
          </div>
          <div className="[&_a]:border-white/30 [&_a]:bg-white/10 [&_a]:text-white [&_button]:border-white/30 [&_button:not(:first-child)]:bg-white/10 [&_button:not(:first-child)]:text-white [&_button:first-child]:bg-white [&_button:first-child]:text-primary">
            <RoomActions room={myRoom} viewer={viewer} onChanged={refresh} showDetails={false} />
          </div>
        </div>
      )}
      {/* Summary / filters */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {FILTERS.map((s) => {
          const meta = STATUS_META[s];
          const active = statusFilter === s;
          return (
            <Tooltip key={s}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(active ? null : s)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border bg-card px-3.5 py-2.5 text-left shadow-[var(--shadow-soft)] transition-all hover:border-ring",
                    active && "border-primary ring-2 ring-primary/15",
                  )}
                >
                  <span className={cn("size-2.5 rounded-full", meta.dot)} />
                  <span className="flex-1 text-[13px] font-medium text-muted-foreground">{meta.label}</span>
                  <span className="font-mono text-xl font-semibold tabular-nums">{counts[s]}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {meta.description}. {active ? "Click to show all rooms." : "Click to filter."}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Tabs value={floor} onValueChange={setFloor}>
          <TabsList>
            <TabsTrigger value="all">All floors</TabsTrigger>
            {floors.map(([level, name]) => (
              <TabsTrigger key={level} value={String(level)}>
                <span className="sm:hidden">{level}F</span>
                <span className="hidden sm:inline">{name}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative sm:ml-auto sm:w-72">
          <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search room, class, or instructor"
            className="pl-9"
            aria-label="Search rooms"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <LiveIndicator live={live} updatedAt={updatedAt} />
        {(statusFilter || q) && (
          <button
            type="button"
            className="text-xs font-medium text-primary hover:underline"
            onClick={() => {
              setStatusFilter(null);
              setQuery("");
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No rooms match" description="Try a different search or clear the status filter." />
      ) : (
        shownFloors.map(([level, name]) => {
          const floorRooms = visible.filter((r) => r.floor_level === level);
          if (!floorRooms.length) return null;
          return (
            <section key={level} aria-labelledby={`floor-${level}`} className="space-y-3">
              <div className="flex items-center gap-3">
                <h2 id={`floor-${level}`} className="text-sm font-semibold">
                  {name}
                </h2>
                <span className="text-xs text-muted-foreground">
                  {floorRooms.length} room{floorRooms.length === 1 ? "" : "s"}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence initial={false}>
                  {floorRooms.map((room) => (
                    <RoomCard key={room.room_id} room={room} viewer={viewer} onChanged={refresh} />
                  ))}
                </AnimatePresence>
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
