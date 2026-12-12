import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  dot,
  className,
}: {
  label: string;
  value: number | string;
  hint?: string;
  dot?: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border bg-card px-4 py-3 shadow-[var(--shadow-soft)]", className)}>
      <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
        {dot && <span className={cn("size-2 rounded-full", dot)} />}
        {label}
      </p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
