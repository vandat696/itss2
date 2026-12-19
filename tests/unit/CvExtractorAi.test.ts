import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import mammoth from "mammoth";
import { clearGeminiCache } from "@/backend/ai/GeminiClient";
import { extractCvFromBuffer } from "@/backend/profile/CvExtractor";

const originalFetch = globalThis.fetch;
let savedKey: string | undefined;
let savedModel: string | undefined;

beforeEach(() => {
  savedKey = process.env.GEMINI_API_KEY;
  savedModel = process.env.GEMINI_MODEL;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_MODEL;
  clearGeminiCache();
});

afterEach(() => {
  if (savedKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = savedKey;
  if (savedModel === undefined) delete process.env.GEMINI_MODEL;
  else process.env.GEMINI_MODEL = savedModel;
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("extractCvFromBuffer với tích hợp AI", () => {
  it("fallback về bộ trích xuất cơ bản khi chưa cấu hình GEMINI_API_KEY", async () => {
    vi.spyOn(mammoth, "extractRawText").mockResolvedValue({
      value: "Sinh viên ngành CNTT. Kỹ năng: ReactJS, TypeScript, Git. Kinh nghiệm: 6 tháng thực tập.",
      messages: [],
    });

    const result = await extractCvFromBuffer(Buffer.from("fake-docx"), "cv.docx", "docx");
    expect(result.status).toBe("EXTRACTED");
    expect(result.usedAi).toBe(false);
    expect(result.extracted.major).toBe("Công nghệ thông tin");
    expect(result.extracted.skills).toEqual(["TypeScript", "React", "Git"]);
    expect(result.extracted.months).toBe(6);
  });

  it("gộp kết quả AI với baseline và chuẩn hóa kỹ năng khi có API key", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "gemini-2.5-flash-lite";

    vi.spyOn(mammoth, "extractRawText").mockResolvedValue({
      value: "Nguyễn Văn B - Sinh viên năm 3 ngành Kỹ thuật phần mềm. Kỹ năng: ReactJS, Node.js, SQL. Dự án: App quản lý lịch học.",
      messages: [],
    });

    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      major: "Kỹ thuật phần mềm",
                      year: "Năm 3",
                      skills: ["React", "ReactJS", "NodeJS", "PostgreSQL"],
                      months: null,
                      experienceSnippet: null,
                      projectsSnippet: "Xây dựng ứng dụng quản lý lịch học sinh viên.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    ) as typeof fetch;

    const result = await extractCvFromBuffer(Buffer.from("fake-docx"), "cv-ai.docx", "docx");
    expect(result.status).toBe("EXTRACTED");
    expect(result.usedAi).toBe(true);
    expect(result.extracted.year).toBe("Năm 3");
    expect(result.extracted.major).toBe("Công nghệ thông tin");
    expect(result.extracted.skills).toContain("React");
    expect(result.extracted.skills).toContain("Node.js");
    expect(result.extracted.skills).toContain("PostgreSQL");
    expect(result.extracted.skills).toContain("SQL");
    expect(result.extracted.skills.filter((s) => s === "React")).toHaveLength(1);
    expect(result.extracted.projectsSnippet).toBe("Xây dựng ứng dụng quản lý lịch học sinh viên.");
    expect(result.rawTextPreview).toContain("Nguyễn Văn B");
  });

  it("không bị crash và giữ kết quả cơ bản kèm cảnh báo khi AI lỗi HTTP 500", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "gemini-2.5-flash-lite";

    vi.spyOn(mammoth, "extractRawText").mockResolvedValue({
      value: "Kỹ năng: Python, SQL, Docker. Kinh nghiệm: 12 tháng phát triển backend.",
      messages: [],
    });

    globalThis.fetch = vi.fn(async () => new Response("server error", { status: 500 })) as typeof fetch;

    const result = await extractCvFromBuffer(Buffer.from("fake-docx"), "cv-err.docx", "docx");
    expect(result.status).toBe("EXTRACTED");
    expect(result.usedAi).toBe(false);
    expect(result.extracted.skills).toEqual(["Python", "SQL", "Docker"]);
    expect(result.extracted.months).toBe(12);
    expect(result.warnings.some((w) => w.includes("AI"))).toBe(true);
  });

  it("gửi PDF inlineData cho Gemini khi PDF scan có ít chữ và dung lượng hợp lệ", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "gemini-2.5-flash-lite";

    let capturedBody = "";
    globalThis.fetch = vi.fn(async (_input, init) => {
      capturedBody = String(init?.body ?? "");
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      major: "Công nghệ thông tin",
                      year: "Năm 4",
                      skills: ["Java", "Spring Boot"],
                      months: 3,
                      experienceSnippet: "Thực tập Java backend 3 tháng.",
                      projectsSnippet: null,
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;

    // Buffer > 100 bytes so inline PDF branch triggers even though PDF is unparseable by unpdf.
    const fakeScannedPdf = Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.alloc(256, 0x20), Buffer.from("\n%%EOF")]);
    const result = await extractCvFromBuffer(fakeScannedPdf, "scan.pdf", "pdf");

    expect(capturedBody).toContain("inline_data");
    expect(capturedBody).toContain("application/pdf");
    expect(result.status).toBe("EXTRACTED");
    expect(result.usedAi).toBe(true);
    expect(result.extracted.year).toBe("Năm 4");
    expect(result.extracted.skills).toEqual(["Java", "Spring Boot"]);
  });
});
