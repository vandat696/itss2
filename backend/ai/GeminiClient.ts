import { createHash } from "node:crypto";
import type { z } from "zod";

const DEFAULT_MODEL = "gemini-2.5-flash-lite";
const FALLBACK_MODELS = ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"] as const;
const DEFAULT_TIMEOUT_MS = 12_000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 60;
const KEY_ENV_NAMES = [
  "GEMINI_API_KEY",
  "GEMINI_API_KEY_2",
  "GEMINI_API_KEY_3",
  "GEMINI_API_KEY_4",
  "GEMINI_API_KEY_5",
  "GEMINI_API_KEY_6",
  "GEMINI_API_KEY_7",
  "GEMINI_API_KEY_8",
  "GEMINI_API_KEY_9",
] as const;

export class AiUnavailableError extends Error {
  constructor(message = "Chưa cấu hình khóa API Gemini.") {
    super(message);
    this.name = "AiUnavailableError";
  }
}

export class AiRequestError extends Error {
  readonly status?: number;
  readonly retryable: boolean;

  constructor(message: string, status?: number, retryable = false) {
    super(message);
    this.name = "AiRequestError";
    this.status = status;
    this.retryable = retryable;
  }
}

export type InlineDataPart = {
  mimeType: string;
  data: string;
};

export type GeminiChatTurn = {
  role: "user" | "assistant";
  content: string;
};

type GenerateBaseOptions = {
  systemPrompt?: string;
  userPrompt: string;
  inlineData?: InlineDataPart;
  temperature?: number;
  useCache?: boolean;
};

export type GenerateJsonOptions<T> = GenerateBaseOptions & {
  schema: z.ZodType<T>;
};

export type GenerateTextOptions = GenerateBaseOptions & {
  history?: GeminiChatTurn[];
};

type CacheEntry = {
  value: string;
  expiresAt: number;
};

const responseCache = new Map<string, CacheEntry>();

export function clearGeminiCache(): void {
  responseCache.clear();
}

function getCache(key: string): string | undefined {
  const entry = responseCache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    responseCache.delete(key);
    return undefined;
  }
  // Refresh LRU order.
  responseCache.delete(key);
  responseCache.set(key, entry);
  return entry.value;
}

function setCache(key: string, value: string): void {
  if (responseCache.has(key)) {
    responseCache.delete(key);
  } else if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function getGeminiApiKeys(): string[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const name of KEY_ENV_NAMES) {
    const raw = process.env[name]?.trim();
    if (raw && !seen.has(raw)) {
      seen.add(raw);
      keys.push(raw);
    }
  }
  return keys;
}

export function hasGeminiApiKey(): boolean {
  return getGeminiApiKeys().length > 0;
}

function getTimeoutMs(): number {
  const raw = Number(process.env.GEMINI_TIMEOUT_MS);
  if (Number.isFinite(raw) && raw >= 500 && raw <= 120_000) return Math.round(raw);
  return DEFAULT_TIMEOUT_MS;
}

function getModelChain(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const models: string[] = [];
  for (const candidate of [configured, ...FALLBACK_MODELS]) {
    if (candidate && !models.includes(candidate)) models.push(candidate);
  }
  return models;
}

export function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  if (fenced) return fenced[1].trim();
  return trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
}

function buildCacheKey(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

function buildBody(options: GenerateTextOptions, jsonMode: boolean) {
  const contents: Array<{ role: "user" | "model"; parts: Array<Record<string, unknown>> }> = [];
  for (const turn of options.history ?? []) {
    contents.push({
      role: turn.role === "assistant" ? "model" : "user",
      parts: [{ text: turn.content }],
    });
  }
  const userParts: Array<Record<string, unknown>> = [];
  if (options.inlineData) {
    userParts.push({
      inline_data: {
        mime_type: options.inlineData.mimeType,
        data: options.inlineData.data,
      },
    });
  }
  userParts.push({ text: options.userPrompt });
  contents.push({ role: "user", parts: userParts });

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: options.temperature ?? (jsonMode ? 0.2 : 0.6),
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  };
  if (options.systemPrompt?.trim()) {
    body.system_instruction = {
      parts: [{ text: options.systemPrompt.trim() }],
    };
  }
  return body;
}

type GeminiResponsePayload = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  error?: { message?: string; status?: string };
};

async function safeReadErrorDetail(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as GeminiResponsePayload;
    return data?.error?.message?.slice(0, 240) ?? "";
  } catch {
    return "";
  }
}

async function callGeminiRaw(options: GenerateTextOptions, jsonMode: boolean): Promise<string> {
  const keys = getGeminiApiKeys();
  if (!keys.length) {
    throw new AiUnavailableError("Chưa cấu hình khóa API Gemini.");
  }

  const models = getModelChain();
  const timeoutMs = getTimeoutMs();
  const body = buildBody(options, jsonMode);
  const useCache = Boolean(options.useCache);
  const cacheKey = useCache
    ? buildCacheKey({
        models,
        jsonMode,
        systemPrompt: options.systemPrompt ?? "",
        userPrompt: options.userPrompt,
        history: options.history ?? [],
        temperature: options.temperature ?? (jsonMode ? 0.2 : 0.6),
        inlineData: options.inlineData
          ? {
              mimeType: options.inlineData.mimeType,
              hash: createHash("sha256").update(options.inlineData.data).digest("hex"),
            }
          : null,
      })
    : "";

  if (useCache) {
    const hit = getCache(cacheKey);
    if (hit !== undefined) return hit;
  }

  let lastError: AiRequestError = new AiRequestError("Không thể kết nối tới dịch vụ AI.", undefined, true);

  for (const model of models) {
    let modelNotFound = false;

    for (const apiKey of keys) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (response.status === 404) {
          modelNotFound = true;
          lastError = new AiRequestError(`Mô hình AI không khả dụng (${model}).`, 404, true);
          break;
        }

        if (response.status === 429 || response.status === 401 || response.status === 403 || response.status >= 500) {
          const detail = await safeReadErrorDetail(response);
          lastError = new AiRequestError(
            detail || `Dịch vụ AI trả về lỗi tạm thời (HTTP ${response.status}).`,
            response.status,
            true,
          );
          continue;
        }

        if (!response.ok) {
          const detail = await safeReadErrorDetail(response);
          throw new AiRequestError(
            detail || `Yêu cầu tới dịch vụ AI không hợp lệ (HTTP ${response.status}).`,
            response.status,
            false,
          );
        }

        const payload = (await response.json()) as GeminiResponsePayload;
        const text = (payload.candidates?.[0]?.content?.parts ?? [])
          .map((part) => (typeof part.text === "string" ? part.text : ""))
          .join("")
          .trim();

        if (!text) {
          lastError = new AiRequestError("Dịch vụ AI không trả về nội dung.", response.status, true);
          continue;
        }

        if (useCache) setCache(cacheKey, text);
        return text;
      } catch (error) {
        if (error instanceof AiRequestError && !error.retryable) {
          throw error;
        }
        if (error instanceof Error && error.name === "AbortError") {
          lastError = new AiRequestError("Dịch vụ AI phản hồi quá thời gian chờ.", 504, true);
          continue;
        }
        lastError = new AiRequestError(
          error instanceof Error ? error.message : "Lỗi mạng khi gọi dịch vụ AI.",
          undefined,
          true,
        );
        continue;
      } finally {
        clearTimeout(timer);
      }
    }

    if (modelNotFound) continue;
    break;
  }

  throw lastError;
}

export async function generateJson<T>(options: GenerateJsonOptions<T>): Promise<T> {
  const raw = await callGeminiRaw({ ...options, useCache: options.useCache ?? true }, true);
  const cleaned = stripJsonFences(raw);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new AiRequestError("Phản hồi JSON từ AI không hợp lệ.", undefined, false);
  }
  const validated = options.schema.safeParse(parsedJson);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    throw new AiRequestError(
      `Dữ liệu AI trả về chưa đúng cấu trúc (${firstIssue?.path.join(".") || "root"}).`,
      undefined,
      false,
    );
  }
  return validated.data;
}

export async function generateText(options: GenerateTextOptions): Promise<string> {
  return callGeminiRaw(options, false);
}
