"use client";

import { useState, useRef, useEffect, useCallback } from "react";
/* eslint-disable @next/next/no-img-element */
import { AIChatMessage } from "./ai-chat-message";
import { AIChatInput } from "./ai-chat-input";
import { AIBadge } from "./ai-badge";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const MAX_MESSAGES = 20;

export function AIChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  async function handleSend(content: string) {
    if (isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
    };

    const assistantId = `assistant-${Date.now()}`;
    const assistantMessage: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    setMessages((prev) => {
      const updated = [...prev, userMessage, assistantMessage];
      // Enforce max messages limit
      if (updated.length > MAX_MESSAGES) {
        return updated.slice(updated.length - MAX_MESSAGES);
      }
      return updated;
    });

    setIsLoading(true);

    try {
      const response = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);

            if (data === "[DONE]") {
              break;
            }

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
              // If not JSON, treat the raw data as text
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
            ? {
                ...m,
                content: `Xin lỗi, đã xảy ra lỗi: ${errorText}. Vui lòng thử lại.`,
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-warm-200 px-6 py-4">
        <img src="/logo.jpg" alt="Latafe AI" className="h-10 w-10 rounded-full object-cover ring-2 ring-evergreen-200" />
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-warm-900">
              Latafe AI Assistant
            </h2>
            <AIBadge />
          </div>
          <p className="text-xs text-warm-500">
            Trợ lý AI cho quản lý nhân sự và vận hành
          </p>
        </div>
      </div>

      {/* Messages area */}
      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto px-6 py-4"
      >
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <img src="/logo.jpg" alt="Latafe AI" className="mb-4 h-16 w-16 rounded-full object-cover ring-2 ring-evergreen-200" />
            <h3 className="mb-1 text-lg font-semibold text-warm-800">
              Xin chào! Tôi là AI Assistant
            </h3>
            <p className="max-w-sm text-sm text-warm-500">
              Tôi có thể giúp bạn phân tích dữ liệu nhân sự, gợi ý lịch làm
              việc, và trả lời các câu hỏi về vận hành quán.
            </p>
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

      {/* Input area */}
      <div className="border-t border-warm-200 px-6 py-4">
        <AIChatInput onSend={handleSend} disabled={isLoading} />
        <p className="mt-2 text-center text-[11px] text-warm-400">
          AI có thể đưa ra thông tin không chính xác. Vui lòng kiểm tra lại các
          dữ liệu quan trọng.
        </p>
      </div>
    </div>
  );
}
