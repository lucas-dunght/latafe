"use client";

import { Brain, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { AIThinking } from "./ai-thinking";

interface AIChatMessageProps {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

function renderMarkdown(text: string): React.ReactNode[] {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Bullet points
    if (line.match(/^\s*[-*]\s+/)) {
      const bulletContent = line.replace(/^\s*[-*]\s+/, "");
      elements.push(
        <li key={i} className="ml-4 list-disc">
          {renderInline(bulletContent)}
        </li>
      );
      continue;
    }

    // Regular line
    if (line.trim() === "") {
      elements.push(<br key={i} />);
    } else {
      elements.push(
        <p key={i} className="mb-1 last:mb-0">
          {renderInline(line)}
        </p>
      );
    }
  }

  return elements;
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(
      <strong key={match.index} className="font-semibold">
        {match[1]}
      </strong>
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function AIChatMessage({ role, content, isStreaming }: AIChatMessageProps) {
  const isUser = role === "user";

  return (
    <div
      className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}
    >
      {/* Avatar */}
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-evergreen-700 text-white">
          <Brain className="h-4 w-4" />
        </div>
      )}
      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warm-200 text-warm-700">
          <User className="h-4 w-4" />
        </div>
      )}

      {/* Message bubble */}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed",
          isUser
            ? "bg-evergreen-50 text-warm-900"
            : "border border-warm-200 border-l-3 border-l-gold-400 bg-white shadow-card text-warm-800"
        )}
      >
        {isStreaming && !content ? (
          <AIThinking />
        ) : (
          <div className="space-y-0.5">{renderMarkdown(content)}</div>
        )}
        {isStreaming && content && (
          <span className="ml-0.5 inline-block h-4 w-1 animate-pulse bg-gold-400" />
        )}
      </div>
    </div>
  );
}
