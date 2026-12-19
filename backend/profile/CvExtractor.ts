import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { z } from "zod";
import { buildCvExtractionPrompts } from "@/backend/ai/AiPrompts";
import { generateJson, hasGeminiApiKey } from "@/backend/ai/GeminiClient";
import {
  canonicalMajor,
  dedupeCanonicalSkills,
  extractMajorFromText,
  extractSkillsFromText,
  plainText,
} from "@/shared/matching/SkillDictionary";
import type { CvExtractionResult } from "@/shared/career/CareerTypes";
import { maxCvPages, type SupportedCvType } from "@/shared/profile/CvUploadRules";

const MIN_READABLE_CHARS = 30;
const MAX_INLINE_PDF_BYTES = 4 * 1024 * 1024;
const MIN_INLINE_PDF_BYTES = 100;

const aiCvSchema = z.object({
  major: z.string().nullable().optional(),
  year: z.string().nullable().optional(),
  skills: z.array(z.string()).default([]),
  months: z.number().nullable().optional(),
  experienceSnippet: z.string().nullable().optional(),
  projectsSnippet: z.string().nullable().optional(),
});

function cleanTextField(value: string | null | undefined, maxLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/\u0000/g, "").trim();
  if (!trimmed || /^null$/i.test(trimmed)) return undefined;
  return trimmed.slice(0, maxLength);
}

function extractExplicitMonths(rawText: string): number | undefined {
  const normalized = plainText(rawText);
  const match = /(?:kinh nghiem|experience)[^\n]{0,40}?(\d+(?:[.,]\d+)?)\s*(thang|months?|nam|years?)(?![a-z])/.exec(
    normalized,
  );
  if (!match) return undefined;
  const amount = Number(match[1].replace(",", ".")) * (/nam|year/.test(match[2]) ? 12 : 1);
  if (!Number.isInteger(amount) || amount < 0 || amount > 600) return undefined;
  return amount;
}

function extractSectionSnippet(rawText: string, headerRegex: RegExp): string | undefined {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const idx = lines.findIndex((line) => headerRegex.test(plainText(line)));
  if (idx === -1) return undefined;
  const collected: string[] = [];
  for (let i = idx + 1; i < Math.min(lines.length, idx + 5); i += 1) {
    const candidate = lines[i];
    if (/^(?:ky nang|skills?|hoc van|education|lien he|contact|chung chi|certifications?)\b/i.test(plainText(candidate))) {
      break;
    }
    collected.push(candidate);
  }
  const snippet = collected.join("\n").trim();
  return snippet ? snippet.slice(0, 800) : undefined;
}

/**
 * Pure parser from extracted CV text. Never fabricates or infers missing fields.
 */
export function extractProfileFromCvText(
  rawText: string,
  fileName: string,
  fileType: SupportedCvType,
): CvExtractionResult {
  const cleaned = rawText.replace(/\u0000/g, "").trim();
  const compactLength = cleaned.replace(/\s+/g, "").length;
  const warnings: string[] = [];

  if (compactLength < MIN_READABLE_CHARS) {
    warnings.push(
      "Không trích xuất được đủ văn bản từ CV (file có thể là PDF scan dạng ảnh hoặc bố cục phức tạp/2 cột). Bạn hãy nhập hoặc chỉnh sửa trực tiếp các thông tin trên biểu mẫu.",
    );
    return {
      status: "NEEDS_MANUAL",
      fileName,
      fileType,
      warnings,
      extracted: { skills: [] },
      rawTextLength: compactLength,
    };
  }

  const skills = extractSkillsFromText(cleaned);
  const major = extractMajorFromText(cleaned);
  const months = extractExplicitMonths(cleaned);
  const experienceSnippet = extractSectionSnippet(cleaned, /^(?:kinh nghiem|work experience|experience)\b/);
  const projectsSnippet = extractSectionSnippet(cleaned, /^(?:du an|projects?|personal projects?)\b/);

  if (!major) warnings.push("Không tìm thấy tên chuyên ngành rõ ràng trong CV — giữ trống để bạn tự nhập.");
  if (!skills.length) warnings.push("Chưa nhận diện được kỹ năng theo từ điển — bạn có thể bổ sung thủ công.");
  if (months === undefined) warnings.push("Không tự suy diễn số tháng kinh nghiệm khi CV chưa ghi rõ.");

  return {
    status: skills.length || major || experienceSnippet || projectsSnippet ? "EXTRACTED" : "NEEDS_MANUAL",
    fileName,
    fileType,
    warnings,
    extracted: {
      major,
      skills,
      months,
      experienceSnippet,
      projectsSnippet,
    },
    rawTextLength: compactLength,
  };
}

function mergeAiWithBaseline(
  baseline: CvExtractionResult,
  ai: z.infer<typeof aiCvSchema>,
  rawTextPreview?: string,
): CvExtractionResult {
  const aiMajorRaw = cleanTextField(ai.major, 160);
  const major = (aiMajorRaw ? canonicalMajor(aiMajorRaw) : undefined) ?? baseline.extracted.major;
  const year = cleanTextField(ai.year, 80) ?? baseline.extracted.year;
  const skills = dedupeCanonicalSkills([
    ...ai.skills.map((skill) => skill.trim()).filter((skill) => skill && skill.length <= 120),
    ...baseline.extracted.skills,
  ]).slice(0, 60);

  let months: number | undefined = baseline.extracted.months ?? undefined;
  if (typeof ai.months === "number" && Number.isFinite(ai.months)) {
    const rounded = Math.round(ai.months);
    if (rounded >= 0 && rounded <= 600) months = rounded;
  }

  const experienceSnippet = cleanTextField(ai.experienceSnippet, 1500) ?? baseline.extracted.experienceSnippet;
  const projectsSnippet = cleanTextField(ai.projectsSnippet, 1500) ?? baseline.extracted.projectsSnippet;

  const warnings: string[] = [];
  if (!major) warnings.push("Không tìm thấy tên chuyên ngành rõ ràng trong CV — giữ trống để bạn tự nhập.");
  if (!skills.length) warnings.push("Chưa nhận diện được kỹ năng rõ ràng trong CV — bạn có thể bổ sung thủ công.");
  if (months === undefined) warnings.push("Không tự suy diễn số tháng kinh nghiệm khi CV chưa ghi rõ.");

  const hasAnyField = Boolean(
    major || year || skills.length || months !== undefined || experienceSnippet || projectsSnippet,
  );

  return {
    status: hasAnyField ? "EXTRACTED" : "NEEDS_MANUAL",
    fileName: baseline.fileName,
    fileType: baseline.fileType,
    warnings,
    extracted: {
      major,
      year,
      skills,
      months,
      experienceSnippet,
      projectsSnippet,
    },
    rawTextLength: baseline.rawTextLength,
    usedAi: true,
    rawTextPreview,
  };
}

async function tryAiExtraction(
  baseline: CvExtractionResult,
  buffer: Buffer,
  fileType: SupportedCvType,
  rawText: string,
  rawTextPreview?: string,
): Promise<CvExtractionResult> {
  if (!hasGeminiApiKey()) {
    return { ...baseline, usedAi: false, rawTextPreview };
  }

  const compactLength = rawText.replace(/\s+/g, "").length;
  const canUseText = compactLength >= MIN_READABLE_CHARS;
  const canUseInlinePdf =
    !canUseText &&
    fileType === "pdf" &&
    buffer.length > MIN_INLINE_PDF_BYTES &&
    buffer.length <= MAX_INLINE_PDF_BYTES;

  if (!canUseText && !canUseInlinePdf) {
    return { ...baseline, usedAi: false, rawTextPreview };
  }

  try {
    const prompts = buildCvExtractionPrompts({
      rawText: canUseText ? rawText : undefined,
      hasInlinePdf: canUseInlinePdf,
    });
    const aiData = await generateJson({
      systemPrompt: prompts.systemPrompt,
      userPrompt: prompts.userPrompt,
      schema: aiCvSchema,
      temperature: 0.1,
      inlineData: canUseInlinePdf
        ? {
            mimeType: "application/pdf",
            data: buffer.toString("base64"),
          }
        : undefined,
    });
    return mergeAiWithBaseline(baseline, aiData, rawTextPreview);
  } catch {
    return {
      ...baseline,
      usedAi: false,
      rawTextPreview,
      warnings: [
        ...baseline.warnings,
        "Chưa dùng được phân tích AI nên hệ thống tạm trích xuất cơ bản từ CV.",
      ],
    };
  }
}

export async function extractCvFromBuffer(
  buffer: Buffer,
  fileName: string,
  fileType: SupportedCvType,
): Promise<CvExtractionResult> {
  let rawText = "";
  let parseFailed = false;
  try {
    if (fileType === "docx") {
      const result = await mammoth.extractRawText({ buffer });
      rawText = result.value ?? "";
    } else {
      const pdf = await getDocumentProxy(new Uint8Array(buffer), {
        disableFontFace: true,
        useSystemFonts: false,
      });
      try {
        if (pdf.numPages > maxCvPages) {
          return {
            status: "NEEDS_MANUAL",
            fileName,
            fileType,
            warnings: [`Có thể đọc CV PDF tối đa ${maxCvPages} trang. Bạn vẫn có thể nhập thủ công.`],
            extracted: { skills: [] },
            rawTextLength: 0,
            usedAi: false,
          };
        }
        const { text } = await extractText(pdf, { mergePages: true });
        rawText = Array.isArray(text) ? text.join("\n") : String(text ?? "");
      } finally {
        await pdf.loadingTask.destroy();
      }
    }
  } catch {
    parseFailed = true;
  }

  const cleaned = rawText.replace(/\u0000/g, "").trim();
  const rawTextPreview = cleaned ? cleaned.slice(0, 500) : undefined;

  if (parseFailed) {
    const fallback: CvExtractionResult = {
      status: "NEEDS_MANUAL",
      fileName,
      fileType,
      warnings: [
        "Không thể đọc nội dung tệp CV (có thể là bản PDF scan, bị khóa hoặc lỗi cấu trúc). Bạn vẫn có thể nhập thủ công đầy đủ thông tin bên dưới.",
      ],
      extracted: { skills: [] },
      rawTextLength: 0,
      usedAi: false,
    };
    return tryAiExtraction(fallback, buffer, fileType, "", undefined);
  }

  const baseline = extractProfileFromCvText(cleaned, fileName, fileType);
  return tryAiExtraction(baseline, buffer, fileType, cleaned, rawTextPreview);
}
