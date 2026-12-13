import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { extractMajorFromText, extractSkillsFromText, plainText } from "@/shared/matching/SkillDictionary";
import type { CvExtractionResult } from "@/shared/career/CareerTypes";
import { maxCvPages, type SupportedCvType } from "@/shared/profile/CvUploadRules";

const MIN_READABLE_CHARS = 30;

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

export async function extractCvFromBuffer(
  buffer: Buffer,
  fileName: string,
  fileType: SupportedCvType,
): Promise<CvExtractionResult> {
  try {
    let rawText = "";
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
          };
        }
        const { text } = await extractText(pdf, { mergePages: true });
        rawText = Array.isArray(text) ? text.join("\n") : String(text ?? "");
      } finally {
        await pdf.loadingTask.destroy();
      }
    }
    return extractProfileFromCvText(rawText, fileName, fileType);
  } catch {
    return {
      status: "NEEDS_MANUAL",
      fileName,
      fileType,
      warnings: [
        "Không thể đọc nội dung tệp CV (có thể là bản PDF scan, bị khóa hoặc lỗi cấu trúc). Bạn vẫn có thể nhập thủ công đầy đủ thông tin bên dưới.",
      ],
      extracted: { skills: [] },
      rawTextLength: 0,
    };
  }
}
