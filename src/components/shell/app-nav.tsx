"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { List } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { NavGroup, NavItem } from "./nav-config";
import { NAV_ICONS } from "./nav-icon";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/" || pathname.startsWith("/rooms");
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

export function SidebarNav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-5" aria-label="Main">
      {groups.map((g, i) => (
        <div key={i} className="flex flex-col gap-0.5">
          {g.label && (
            <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{g.label}</p>
          )}
          {g.items.map((item) => (
            <SideLink key={item.key} item={item} active={isActive(pathname, item.href)} />
          ))}
        </div>
      ))}
    </nav>
  );
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = NAV_ICONS[item.key];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-glass hover:text-foreground",
        active && "bg-glass text-primary",
      )}
    >
      <Icon className="size-[18px]" weight={active ? "fill" : "regular"} />
      {item.label}
    </Link>
  );
}

export function BottomNav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const all = groups.flatMap((g) => g.items);
  const primary = all.filter((i) => i.primary).slice(0, 4);
  const hasMore = all.length > primary.length;

  return (
    <>
      <nav
        aria-label="Main"
        className="glass fixed inset-x-0 bottom-0 z-40 border-t pb-safe lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch justify-around px-2 pt-1.5">
          {primary.map((item) => {
            const Icon = NAV_ICONS[item.key];
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-16 flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground",
                  active && "text-primary",
                )}
              >
                <Icon className="size-6" weight={active ? "fill" : "regular"} />
                {item.short ?? item.label}
              </Link>
            );
          })}
          {hasMore && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex min-w-16 flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground"
            >
              <List className="size-6" />
              More
            </button>
          )}
        </div>
      </nav>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Menu</DialogTitle>
          <div onClick={() => setOpen(false)}>
            <SidebarNav groups={groups} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
