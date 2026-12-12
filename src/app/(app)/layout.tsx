import Link from "next/link";
import { redirect } from "next/navigation";
import { requireViewer } from "@/lib/auth";
import { Logo } from "@/components/brand/logo";
import { navFor } from "@/components/shell/nav-config";
import { BottomNav, SidebarNav } from "@/components/shell/app-nav";
import { NotificationsBell } from "@/components/shell/notifications-bell";
import { UserMenu } from "@/components/shell/user-menu";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer();
  if (viewer.mustChangePassword) redirect("/auth/set-password");
  const groups = navFor(viewer.role);
  const name = viewer.instructor?.full_name ?? viewer.fullName;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-card/60 px-3 py-4 lg:flex">
        <Link href="/" className="mb-6 px-2">
          <Logo />
        </Link>
        <div className="flex-1 overflow-y-auto">
          <SidebarNav groups={groups} />
        </div>
        <div className="border-t pt-3">
          <UserMenu name={name} email={viewer.email} role={viewer.role} photoUrl={viewer.instructor?.photo_url} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="glass sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-4 lg:hidden">
          <Link href="/">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <NotificationsBell userId={viewer.userId} />
            <UserMenu name={name} email={viewer.email} role={viewer.role} photoUrl={viewer.instructor?.photo_url} />
          </div>
        </header>
        <div className="pointer-events-none fixed top-3 right-4 z-30 hidden lg:block">
          <div className="pointer-events-auto rounded-xl border bg-card/80 shadow-[var(--shadow-soft)] backdrop-blur">
            <NotificationsBell userId={viewer.userId} />
          </div>
        </div>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">{children}</main>
      </div>
      <BottomNav groups={groups} />
    </div>
  );
}
