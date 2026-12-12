"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SignOut } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ReleaseDialog } from "@/components/rooms/release-dialog";
import type { RoomStatusRow } from "@/lib/database.types";
import { fmtDuration, fmtTime } from "@/lib/time";

export function ActiveSessions({ rooms }: { rooms: RoomStatusRow[] }) {
  const router = useRouter();
  const [target, setTarget] = useState<RoomStatusRow | null>(null);
  if (!rooms.length) return <p className="text-sm text-muted-foreground">No rooms are occupied right now.</p>;
  return (
    <>
      <ul className="divide-y">
        {rooms.map((r) => (
          <li key={r.room_id} className="flex flex-wrap items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {r.room_name} · {r.occupant_name}
                {r.is_overdue && (
                  <Badge variant="destructive" className="ml-2">
                    Overdue
                  </Badge>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                Since {fmtTime(r.occupied_since)} ({fmtDuration(r.occupied_since!)}) · expected until {fmtTime(r.expected_end_at)}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setTarget(r)}>
              <SignOut /> Force release
            </Button>
          </li>
        ))}
      </ul>
      {target && (
        <ReleaseDialog
          asAdmin
          open
          onOpenChange={(o) => !o && setTarget(null)}
          roomName={target.room_name}
          occupancyId={target.occupancy_id!}
          occupantName={target.occupant_name ?? ""}
          since={target.occupied_since!}
          onDone={() => router.refresh()}
        />
      )}
    </>
  );
}
