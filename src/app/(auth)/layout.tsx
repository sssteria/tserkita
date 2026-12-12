import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <Logo className="[&>span:first-child]:bg-white/12 [&>span:first-child]:ring-1 [&>span:first-child]:ring-white/20" />
        <div className="relative z-10 max-w-md">
          <p className="text-sm font-medium text-white/70">DOrSU · Faculty of Computing, Engineering, and Technology</p>
          <h1 className="mt-3 text-4xl leading-[1.1] font-semibold">See which IT Building rooms are free right now.</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-white/75">
            Check room status as it happens, reserve a room for later, and mark rooms occupied or free with one tap.
          </p>
        </div>
        <FloorIllustration />
      </aside>
      <main className="flex flex-col items-center justify-center px-5 py-10">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}

function FloorIllustration() {
  const floors = [
    ["#DC5151", "#2EAA69", "#C58328", "#2EAA69", "#356DB8"],
    ["#2EAA69", "#DC5151", "#2EAA69", "#2EAA69"],
  ];
  return (
    <div className="relative z-10 flex flex-col gap-2" aria-hidden>
      {floors.map((rooms, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-7 font-mono text-[11px] text-white/50">{2 - i}F</span>
          {rooms.map((c, j) => (
            <span key={j} className="h-11 flex-1 rounded-md border border-white/12 bg-white/6 p-2">
              <span className="block size-2 rounded-full" style={{ backgroundColor: c }} />
            </span>
          ))}
          {rooms.length === 4 && <span className="flex-1" />}
        </div>
      ))}
    </div>
  );
}
