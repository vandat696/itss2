import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  AiUnavailableError,
  clearGeminiCache,
  generateJson,
  hasGeminiApiKey,
  stripJsonFences,
} from "@/backend/ai/GeminiClient";

const originalFetch = globalThis.fetch;
const envKeys = [
  "GEMINI_API_KEY",
  "GEMINI_API_KEY_2",
  "GEMINI_API_KEY_3",
  "GEMINI_MODEL",
  "GEMINI_TIMEOUT_MS",
] as const;

let savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  savedEnv = {};
  for (const key of envKeys) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
  clearGeminiCache();
});

afterEach(() => {
  for (const key of envKeys) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

function geminiOk(text: string) {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text }] } }],
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

describe("GeminiClient", () => {
  it("kiểm tra hasGeminiApiKey với các biến môi trường khóa dự phòng", async () => {
    expect(hasGeminiApiKey()).toBe(false);
    await expect(
      generateJson({
        userPrompt: "test",
        schema: z.object({ ok: z.boolean() }),
      }),
    ).rejects.toBeInstanceOf(AiUnavailableError);

    process.env.GEMINI_API_KEY_2 = "spare-key";
    expect(hasGeminiApiKey()).toBe(true);
  });

  it("loại bỏ markdown code fences quanh JSON", () => {
    expect(stripJsonFences('```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(stripJsonFences('```\n{"b":"ok"}\n```')).toBe('{"b":"ok"}');
    expect(stripJsonFences('  {"c":true}  ')).toBe('{"c":true}');
  });

  it("chuyển sang khóa tiếp theo khi gặp HTTP 429", async () => {
    process.env.GEMINI_API_KEY = "key-1";
    process.env.GEMINI_API_KEY_2 = "key-2";
    process.env.GEMINI_MODEL = "gemini-2.5-flash-lite";

    const calledUrls: string[] = [];
    globalThis.fetch = vi.fn(async (input) => {
      const url = String(input);
      calledUrls.push(url);
      if (url.includes("key=key-1")) {
        return new Response(JSON.stringify({ error: { message: "quota exceeded" } }), { status: 429 });
      }
      return geminiOk('```json\n{"status":"ok"}\n```');
    }) as typeof fetch;

    const result = await generateJson({
      userPrompt: "check 429 failover",
      schema: z.object({ status: z.string() }),
    });

    expect(result).toEqual({ status: "ok" });
    expect(calledUrls).toHaveLength(2);
    expect(calledUrls[0]).toContain("key=key-1");
    expect(calledUrls[1]).toContain("key=key-2");
  });

  it("chuyển sang khóa tiếp theo khi yêu cầu bị timeout (AbortError)", async () => {
    process.env.GEMINI_API_KEY = "key-timeout";
    process.env.GEMINI_API_KEY_2 = "key-ok";
    process.env.GEMINI_MODEL = "gemini-2.5-flash-lite";

    const calledUrls: string[] = [];
    globalThis.fetch = vi.fn(async (input) => {
      const url = String(input);
      calledUrls.push(url);
      if (url.includes("key=key-timeout")) {
        const abortErr = new Error("Request aborted");
        abortErr.name = "AbortError";
        throw abortErr;
      }
      return geminiOk('{"value":42}');
    }) as typeof fetch;

    const result = await generateJson({
      userPrompt: "check timeout failover",
      schema: z.object({ value: z.number() }),
    });

    expect(result).toEqual({ value: 42 });
    expect(calledUrls).toHaveLength(2);
  });

  it("tự động fallback model khác khi model cấu hình trả về HTTP 404", async () => {
    process.env.GEMINI_API_KEY = "key-1";
    process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";

    const calledUrls: string[] = [];
    globalThis.fetch = vi.fn(async (input) => {
      const url = String(input);
      calledUrls.push(url);
      if (url.includes("gemini-3.5-flash-lite")) {
        return new Response(JSON.stringify({ error: { message: "model not found" } }), { status: 404 });
      }
      return geminiOk('{"model":"fallback-worked"}');
    }) as typeof fetch;

    const result = await generateJson({
      userPrompt: "check 404 model fallback",
      schema: z.object({ model: z.string() }),
    });

    expect(result).toEqual({ model: "fallback-worked" });
    expect(calledUrls[0]).toContain("gemini-3.5-flash-lite");
    expect(calledUrls[1]).toContain("gemini-2.5-flash-lite");
  });

  it("dùng cache trong bộ nhớ cho các yêu cầu giống hệt nhau", async () => {
    process.env.GEMINI_API_KEY = "key-cache";
    process.env.GEMINI_MODEL = "gemini-2.5-flash-lite";

    const fetchMock = vi.fn(async () => geminiOk('{"cached":true}'));
    globalThis.fetch = fetchMock as typeof fetch;

    const schema = z.object({ cached: z.boolean() });
    const first = await generateJson({ userPrompt: "same prompt", schema });
    const second = await generateJson({ userPrompt: "same prompt", schema });

    expect(first).toEqual({ cached: true });
    expect(second).toEqual({ cached: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
