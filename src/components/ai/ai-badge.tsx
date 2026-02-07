import { cn } from "@/lib/utils";

interface AIBadgeProps {
  className?: string;
}

export function AIBadge({ className }: AIBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-gradient-to-r from-gold-500 to-gold-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white",
        className
      )}
    >
      AI
    </span>
  );
}
