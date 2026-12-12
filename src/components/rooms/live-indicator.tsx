import { fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export function LiveIndicator({ live, updatedAt }: { live: boolean; updatedAt: Date }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" title={`Last updated ${fmtTime(updatedAt)}`}>
      <span className="relative flex size-2">
        {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-available opacity-60" />}
        <span className={cn("relative inline-flex size-2 rounded-full", live ? "bg-available" : "bg-inactive")} />
      </span>
      {live ? "Live" : "Connecting…"} · {fmtTime(updatedAt)}
    </span>
  );
}
