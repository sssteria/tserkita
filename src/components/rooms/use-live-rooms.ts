"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RoomStatusRow } from "@/lib/database.types";

/** Room statuses kept up to date through Supabase Realtime, plus a periodic refresh (schedules change with the clock). */
export function useLiveRooms(initial: RoomStatusRow[]) {
  const [rooms, setRooms] = useState(initial);
  const [live, setLive] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(() => new Date());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    const { data, error } = await createClient().rpc("get_room_statuses");
    if (!error && data) {
      setRooms(data);
      setUpdatedAt(new Date());
    }
  }, []);

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(refresh, 300);
  }, [refresh]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`room-monitor:${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "room_occupancy" }, schedule)
      .on("postgres_changes", { event: "*", schema: "public", table: "room_reservations" }, schedule)
      .on("postgres_changes", { event: "*", schema: "public", table: "schedule_releases" }, schedule)
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    const interval = setInterval(refresh, 30_000);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [refresh, schedule]);

  return { rooms, live, updatedAt, refresh };
}
