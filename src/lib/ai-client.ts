import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/prisma";

// Cache the DB key for 60s to avoid hitting DB on every request
let cachedDbKey: string | null = null;
let cacheTime = 0;
const CACHE_TTL = 60_000;

async function getApiKey(): Promise<string | null> {
  // Env var takes priority
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;

  // Check cache
  if (cachedDbKey && Date.now() - cacheTime < CACHE_TTL) return cachedDbKey;

  // Fetch from DB
  try {
    const config = await prisma.systemConfig.findUnique({
      where: { key: "anthropic_api_key" },
    });
    cachedDbKey = config?.value || null;
    cacheTime = Date.now();
    return cachedDbKey;
  } catch {
    return null;
  }
}

// Call this to invalidate cache when key is updated
export function invalidateAIKeyCache() {
  cachedDbKey = null;
  cacheTime = 0;
}

function createClient(apiKey: string): Anthropic {
  return new Anthropic({ apiKey });
}

interface AIRequest {
  system: string;
  userMessage: string;
  maxTokens?: number;
  temperature?: number;
}

interface AIResponse {
  content: string;
  usage: { inputTokens: number; outputTokens: number };
}

export async function isAIAvailable(): Promise<boolean> {
  const key = await getApiKey();
  return !!key;
}

export async function callAI(request: AIRequest): Promise<AIResponse | null> {
  const apiKey = await getApiKey();
  if (!apiKey) return null;

  const client = createClient(apiKey);

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: request.maxTokens ?? 2048,
      temperature: request.temperature ?? 0.3,
      system: request.system,
      messages: [{ role: "user", content: request.userMessage }],
    });

    const textBlock = response.content.find(
      (b): b is Anthropic.TextBlock => b.type === "text"
    );

    return {
      content: textBlock?.text ?? "",
      usage: {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      },
    };
  } catch (error) {
    console.error("AI call failed:", error);
    return null;
  }
}

export async function streamAI(
  request: AIRequest
): Promise<ReadableStream<Uint8Array>> {
  const encoder = new TextEncoder();
  const apiKey = await getApiKey();

  if (!apiKey) {
    return new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ text: "[AI không khả dụng. Vui lòng cấu hình API Key trong Cài đặt → Tài khoản.]" })}\n\n`
          )
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });
  }

  const client = createClient(apiKey);

  return new ReadableStream({
    async start(controller) {
      try {
        const stream = client.messages.stream({
          model: "claude-sonnet-4-20250514",
          max_tokens: request.maxTokens ?? 2048,
          temperature: request.temperature ?? 0.3,
          system: request.system,
          messages: [{ role: "user", content: request.userMessage }],
        });

        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ text: event.delta.text })}\n\n`
              )
            );
          }
        }

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error) {
        console.error("AI stream failed:", error);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ text: "\n\n[Lỗi kết nối AI. Vui lòng thử lại.]" })}\n\n`
          )
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      }
    },
  });
}

export function parseJSONFromAI<T = unknown>(text: string): T | null {
  // Try direct parse first
  try {
    return JSON.parse(text) as T;
  } catch {
    // noop
  }

  // Extract JSON object from mixed text
  const objectMatch = text.match(/\{[\s\S]*\}/);
  if (objectMatch) {
    try {
      return JSON.parse(objectMatch[0]) as T;
    } catch {
      // noop
    }
  }

  // Extract JSON array from mixed text
  const arrayMatch = text.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try {
      return JSON.parse(arrayMatch[0]) as T;
    } catch {
      // noop
    }
  }

  return null;
}
