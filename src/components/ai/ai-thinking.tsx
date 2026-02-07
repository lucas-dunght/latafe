"use client";

import { cn } from "@/lib/utils";

interface AIThinkingProps {
  className?: string;
}

export function AIThinking({ className }: AIThinkingProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex items-center gap-1">
        <span
          className="inline-block h-2 w-2 rounded-full bg-gold-400"
          style={{
            animation: "ai-dot-pulse 1.4s ease-in-out infinite",
            animationDelay: "0s",
          }}
        />
        <span
          className="inline-block h-2 w-2 rounded-full bg-gold-400"
          style={{
            animation: "ai-dot-pulse 1.4s ease-in-out infinite",
            animationDelay: "0.2s",
          }}
        />
        <span
          className="inline-block h-2 w-2 rounded-full bg-gold-400"
          style={{
            animation: "ai-dot-pulse 1.4s ease-in-out infinite",
            animationDelay: "0.4s",
          }}
        />
      </div>
      <span className="text-sm text-warm-500">Đang suy nghĩ...</span>

      <style jsx>{`
        @keyframes ai-dot-pulse {
          0%,
          80%,
          100% {
            opacity: 0.3;
            transform: scale(0.8);
          }
          40% {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );
}
