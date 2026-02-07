"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
/* eslint-disable @next/next/no-img-element */
import { Bot, X, Send, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { AIChatMessage } from "./ai-chat-message";
import { AIBadge } from "./ai-badge";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const MAX_MESSAGES = 20;

const SUGGESTIONS = [
  "Ai làm nhiều giờ nhất?",
  "Chi phí nhân sự tháng này",
  "Bất thường chấm công?",
];

export function AIFab() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [value, setValue] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isAIPage = pathname === "/ai";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  // Hide on AI full page
  if (isAIPage) return null;

  async function handleSend(content: string) {
    if (isLoading || !content.trim()) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: content.trim(),
    };

    const assistantId = `assistant-${Date.now()}`;
    const assistantMessage: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    setMessages((prev) => {
      const updated = [...prev, userMessage, assistantMessage];
      if (updated.length > MAX_MESSAGES) {
        return updated.slice(updated.length - MAX_MESSAGES);
      }
      return updated;
    });

    setValue("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content.trim(),
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;

        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;

            try {
              const parsed = JSON.parse(data);
              const token = parsed.content || parsed.text || parsed.token || "";
              if (token) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + token }
                      : m
                  )
                );
              }
            } catch {
              if (data.trim()) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + data }
                      : m
                  )
                );
              }
            }
          }
        }
      }
    } catch (error) {
      const errorText =
        error instanceof Error ? error.message : "Lỗi không xác định";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `Xin lỗi, đã xảy ra lỗi: ${errorText}` }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      {/* Chat window */}
      <div
        className={cn(
          "fixed bottom-20 right-6 z-50 flex flex-col",
          "w-[380px] h-[560px] max-h-[80vh]",
          "rounded-3xl bg-white border border-warm-200 shadow-2xl shadow-warm-900/10",
          "transition-all duration-300 origin-bottom-right",
          open
            ? "scale-100 opacity-100 translate-y-0"
            : "scale-95 opacity-0 translate-y-4 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-warm-100">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img src="/logo.jpg" alt="Latafe AI" className="h-10 w-10 rounded-2xl object-cover ring-2 ring-evergreen-200" />
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 border-2 border-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-warm-900">Latafe AI</h3>
                <AIBadge />
              </div>
              <p className="text-[11px] text-warm-500">Trợ lý quản lý nhân sự</p>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-warm-400 transition-colors hover:bg-warm-100 hover:text-warm-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-evergreen-50">
                <Sparkles className="h-7 w-7 text-evergreen-600" />
              </div>
              <h4 className="text-sm font-semibold text-warm-800 mb-1">
                Xin chào Boss!
              </h4>
              <p className="text-xs text-warm-500 leading-relaxed mb-5">
                Hỏi tôi bất kỳ điều gì về nhân sự, chấm công, lương bổng.
              </p>
              <div className="flex flex-col gap-2 w-full">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSend(s)}
                    disabled={isLoading}
                    className="w-full text-left rounded-2xl border border-warm-200 bg-warm-50 px-4 py-2.5 text-xs text-warm-700 transition-all hover:border-evergreen-300 hover:bg-evergreen-50 hover:text-evergreen-700 active:scale-[0.98] disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <AIChatMessage
              key={message.id}
              role={message.role}
              content={message.content}
              isStreaming={
                isLoading &&
                message.role === "assistant" &&
                message.id === messages[messages.length - 1]?.id
              }
            />
          ))}
        </div>

        {/* Input */}
        <div className="border-t border-warm-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(value);
                }
              }}
              disabled={isLoading}
              placeholder="Hỏi AI..."
              className={cn(
                "h-10 flex-1 rounded-2xl border border-warm-200 bg-warm-50 px-4 text-sm text-warm-900",
                "placeholder:text-warm-400",
                "focus:border-evergreen-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-evergreen-400/20",
                "disabled:opacity-50 transition-colors"
              )}
            />
            <button
              onClick={() => handleSend(value)}
              disabled={isLoading || !value.trim()}
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-all",
                value.trim()
                  ? "bg-evergreen-700 text-white shadow-sm hover:bg-evergreen-800 active:scale-95"
                  : "bg-warm-100 text-warm-400"
              )}
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* FAB button */}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "fixed bottom-6 right-6 z-50",
          "flex h-12 w-12 items-center justify-center",
          "rounded-full shadow-lg",
          "transition-all duration-300 hover:scale-110 hover:shadow-xl",
          "active:scale-95 group",
          open
            ? "bg-warm-800 text-white shadow-warm-900/20 hover:shadow-warm-900/30"
            : "bg-gradient-to-br from-evergreen-600 to-evergreen-800 text-white shadow-evergreen-700/30 hover:shadow-evergreen-700/40"
        )}
        title="AI Trợ lý"
      >
        <Bot
          className={cn(
            "h-6 w-6 transition-all duration-300",
            open ? "rotate-0 scale-0 opacity-0 absolute" : "rotate-0 scale-100 opacity-100"
          )}
        />
        <X
          className={cn(
            "h-5 w-5 transition-all duration-300",
            open ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0 absolute"
          )}
        />
        {/* Pulse ring - only when closed */}
        {!open && (
          <span className="absolute inset-0 rounded-full animate-ping bg-evergreen-400 opacity-20" />
        )}
        {/* Label tooltip - only when closed */}
        {!open && (
          <span className="absolute right-full mr-3 whitespace-nowrap rounded-lg bg-warm-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 pointer-events-none">
            AI Trợ lý
          </span>
        )}
      </button>
    </>
  );
}
