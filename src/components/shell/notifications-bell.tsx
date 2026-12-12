"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Checks } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { fmtDateTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Tables } from "@/lib/database.types";

type Note = Pick<Tables<"notifications">, "id" | "title" | "body" | "link" | "read_at" | "created_at">;

export function NotificationsBell({ userId }: { userId: string }) {
  const [items, setItems] = useState<Note[]>([]);

  useEffect(() => {
    const supabase = createClient();
    const load = () =>
      supabase
        .from("notifications")
        .select("id, title, body, link, read_at, created_at")
        .order("created_at", { ascending: false })
        .limit(15)
        .then(({ data }) => setItems(data ?? []));
    load();
    const channel = supabase
      .channel(`notifications:${userId}:${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const unread = items.filter((n) => !n.read_at).length;

  async function markAllRead() {
    const ids = items.filter((n) => !n.read_at).map((n) => n.id);
    if (!ids.length) return;
    setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })));
    await createClient().from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`} className="relative">
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-semibold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-semibold">Notifications</p>
          <Button variant="ghost" size="sm" onClick={markAllRead} disabled={!unread}>
            <Checks /> Mark all read
          </Button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
          ) : (
            items.map((n) => {
              const body = (
                <div className={cn("border-b px-3 py-2.5 last:border-0", !n.read_at && "bg-glass/60")}>
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {!n.read_at && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                    {n.title}
                  </p>
                  {n.body && <p className="mt-0.5 text-[13px] text-muted-foreground">{n.body}</p>}
                  <p className="mt-1 text-[11px] text-muted-foreground">{fmtDateTime(n.created_at)}</p>
                </div>
              );
              return n.link ? (
                <Link key={n.id} href={n.link} className="block hover:bg-muted/50">
                  {body}
                </Link>
              ) : (
                <div key={n.id}>{body}</div>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
