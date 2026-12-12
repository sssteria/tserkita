import { CircleNotch } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return <CircleNotch className={cn("size-4 animate-spin", className)} aria-hidden />;
}
