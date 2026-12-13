import { describe, expect, it } from "vitest";
import { extractProfileFromCvText } from "@/backend/profile/CvExtractor";
import { detectCvFileType } from "@/shared/profile/CvUploadRules";
import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";

describe("trích xuất CV PDF/DOCX và chuẩn hóa kỹ năng", () => {
  it("trích xuất thông tin cơ bản và gộp các tên kỹ năng đồng nghĩa (React + ReactJS)", () => {
    const sampleCv = `
      Nguyễn Văn A - Sinh viên ngành CNTT năm 3
      Kỹ năng: HTML5, CSS3, React, ReactJS, JavaScript, JS, Git
      Kinh nghiệm: 6 tháng kinh nghiệm thực tập web frontend
      Dự án: Xây dựng cổng thông tin sinh viên bằng React.js và TypeScript
    `;
    const result = extractProfileFromCvText(sampleCv, "cv-sv.pdf", "pdf");
    expect(result.status).toBe("EXTRACTED");
    expect(result.extracted.major).toBe("Công nghệ thông tin");
    expect(result.extracted.months).toBe(6);
    expect(result.extracted.skills).toEqual(["JavaScript", "TypeScript", "React", "HTML", "CSS", "Git"]);
    expect(result.extracted.skills.filter((s) => s === "React")).toHaveLength(1);
  });

  it("không tự suy diễn trường bị thiếu khi CV không ghi rõ chuyên ngành hoặc số tháng", () => {
    const minimalCv = "Kỹ năng sử dụng: Python, SQL, Excel để xử lý báo cáo hàng tuần trong câu lạc bộ.";
    const result = extractProfileFromCvText(minimalCv, "cv-minimal.docx", "docx");
    expect(result.status).toBe("EXTRACTED");
    expect(result.extracted.major).toBeUndefined();
    expect(result.extracted.months).toBeUndefined();
    expect(result.extracted.skills).toEqual(["Python", "SQL", "Excel"]);
    expect(result.warnings.some((w) => w.includes("Không tự suy diễn"))).toBe(true);
  });

  it("nhận diện PDF scan / ít chữ và hướng dẫn nhập thủ công", () => {
    const scanned = extractProfileFromCvText("   \n  ", "scan.pdf", "pdf");
    expect(scanned.status).toBe("NEEDS_MANUAL");
    expect(scanned.extracted.skills).toEqual([]);
    expect(scanned.warnings[0]).toContain("PDF scan");
  });

  it("kiểm tra chữ ký tệp PDF và DOCX hợp lệ và khử trùng kỹ năng", () => {
    expect(detectCvFileType("resume.pdf", "application/pdf", Buffer.from("%PDF-1.7"))).toBe("pdf");
    expect(detectCvFileType("bad.pdf", "application/pdf", Buffer.from("invalid"))).toBeNull();
    expect(
      detectCvFileType(
        "resume.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]),
      ),
    ).toBe("docx");
    expect(dedupeCanonicalSkills(["React", "ReactJS", "react.js", "NodeJS", "Node.js"])).toEqual(["React", "Node.js"]);
  });
});
