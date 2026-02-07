"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface AIChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

const SUGGESTIONS = [
  "Ai làm nhiều giờ nhất tuần này?",
  "Phân tích chi phí nhân sự tháng này",
  "Có bất thường nào trong chấm công?",
  "Gợi ý lịch làm việc tối ưu",
];

export function AIChatInput({ onSend, disabled }: AIChatInputProps) {
  const [value, setValue] = useState("");

  function handleSend() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleSuggestionClick(suggestion: string) {
    if (disabled) return;
    onSend(suggestion);
  }

  return (
    <div className="space-y-3">
      {/* Suggestion chips - shown when input is empty */}
      {!value.trim() && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={disabled}
              onClick={() => handleSuggestionClick(suggestion)}
              className={cn(
                "rounded-full border border-warm-200 bg-white px-3 py-1.5 text-xs text-warm-600",
                "transition-colors hover:border-evergreen-300 hover:bg-evergreen-50 hover:text-evergreen-700",
                "disabled:cursor-not-allowed disabled:opacity-50"
              )}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Input row */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder="Hỏi AI bất cứ điều gì..."
            className={cn(
              "h-11 w-full rounded-2xl border border-warm-200 bg-white px-4 pr-12 text-sm text-warm-900",
              "placeholder:text-warm-400",
              "focus:border-evergreen-400 focus:outline-none focus:ring-2 focus:ring-evergreen-400/20",
              "disabled:cursor-not-allowed disabled:opacity-50",
              "transition-colors"
            )}
          />
        </div>
        <Button
          size="icon"
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="h-11 w-11 shrink-0 rounded-2xl bg-evergreen-700 text-white hover:bg-evergreen-800"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
