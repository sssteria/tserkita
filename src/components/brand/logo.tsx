import { cn } from "@/lib/utils";

/** Wordmark: a simple building-floor glyph + name. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden>
          <rect x="4" y="4" width="16" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.8" />
          <rect x="4" y="13" width="16" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="8.2" cy="7.5" r="1.3" fill="#A9C9A9" />
          <circle cx="8.2" cy="16.5" r="1.3" fill="currentColor" />
        </svg>
      </span>
      {!compact && <span className="text-[17px]">TSERKITA</span>}
    </span>
  );
}
