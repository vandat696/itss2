import { describe, expect, it } from "vitest";
import { MatchingService, type Evidence, type Requirement } from "@/shared/matching/JobMatchingRules";
import {
  dedupeNormalizedRequirements,
  normalizeEvidence,
  normalizeRequirement,
} from "@/shared/matching/SkillNormalizer";

describe("chuẩn hóa kỹ năng và điều kiện trước khi đối chiếu", () => {
  it("chuẩn hóa từ đồng nghĩa (alias) và loại bỏ trùng lặp kỹ năng trước khi đối chiếu", () => {
    const profile: Evidence = {
      major: "CNTT",
      skills: ["ReactJS", "react.js", "JS", "HTML5", "NodeJS", "Postgres"],
      months: 6,
      availability: [{ day: 2, start: "09:00", end: "12:00" }],
    };

    const normalized = normalizeEvidence(profile)!;
    expect(normalized.major).toBe("Công nghệ thông tin");
    expect(normalized.skills).toEqual(["React", "JavaScript", "HTML", "Node.js", "PostgreSQL"]);

    const requirements: Requirement[] = [
      { id: "1", type: "REQUIRED", kind: "SKILL", value: "React" },
      { id: "2", type: "REQUIRED", kind: "SKILL", value: "JavaScript" },
      { id: "3", type: "REQUIRED", kind: "SKILL", value: "HTML" },
      { id: "4", type: "PREFERRED", kind: "SKILL", value: "Node.js" },
      { id: "5", type: "PREFERRED", kind: "SKILL", value: "PostgreSQL" },
      { id: "6", type: "REQUIRED", kind: "MAJOR", value: "Information Technology" },
    ];
    const items = new MatchingService().assess(profile, requirements);
    expect(items.map((item) => item.outcome)).toEqual(["MET", "MET", "MET", "MET", "MET", "MET"]);
  });

  it("tách bạch rõ hồ sơ thiếu kinh nghiệm (null -> UNKNOWN) với chưa đạt (0 < 6 -> GAP)", () => {
    const req: Requirement = { id: "exp", type: "REQUIRED", kind: "EXPERIENCE", value: "6 tháng" };
    expect(normalizeRequirement(req).value).toBe("6");

    const missingExperienceProfile: Evidence = {
      major: "Công nghệ thông tin",
      skills: ["HTML"],
      months: null,
      availability: [],
    };
    const zeroExperienceProfile: Evidence = {
      ...missingExperienceProfile,
      months: 0,
    };

    const missingResult = new MatchingService().assess(missingExperienceProfile, [req]);
    const zeroResult = new MatchingService().assess(zeroExperienceProfile, [req]);

    expect(missingResult[0].outcome).toBe("UNKNOWN");
    expect(zeroResult[0].outcome).toBe("GAP");
  });

  it("gộp các tiêu chí trùng lặp theo tên chuẩn hóa và giữ mức độ ưu tiên cao hơn", () => {
    const deduped = dedupeNormalizedRequirements([
      { id: "a", type: "PREFERRED", kind: "SKILL", value: "ReactJS" },
      { id: "b", type: "REQUIRED", kind: "SKILL", value: "React" },
      { id: "c", type: "REQUIRED", kind: "AVAILABILITY", value: "2  9:00-12:00" },
    ]);
    expect(deduped).toHaveLength(2);
    expect(deduped[0]).toMatchObject({ value: "React", type: "REQUIRED" });
    expect(deduped[1]).toMatchObject({ value: "2 09:00-12:00" });
  });
});
