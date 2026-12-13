import { describe, expect, it } from "vitest";
import { commonDemoJobs, createJobApiSchema, findDuplicateJob } from "@/shared/jobs/CommonDemoJobs";

describe("bộ 5 JD mẫu dùng chung và quy tắc API đăng ký JD", () => {
  it("cung cấp đúng 5 tin tuyển dụng mẫu dùng chung có đầy đủ trường cơ bản", () => {
    expect(commonDemoJobs).toHaveLength(5);
    const ids = new Set(commonDemoJobs.map((job) => job.id));
    expect(ids.size).toBe(5);
    for (const job of commonDemoJobs) {
      expect(job.title).toBeTruthy();
      expect(job.company).toBeTruthy();
      expect(job.major).toBeTruthy();
      expect(job.schedule).toBeTruthy();
      expect(job.sourceUrl).toMatch(/^https?:\/\//);
      expect(job.criteria.length).toBeGreaterThan(0);
    }
  });

  it("kiểm tra dữ liệu bắt buộc và định dạng URL nguồn hợp lệ", () => {
    const valid = createJobApiSchema.safeParse({
      title: "Thực tập sinh QA",
      company: "TechVN",
      major: "Công nghệ thông tin",
      schedule: "Thứ 3, 09:00–12:00",
      sessionsPerWeek: 3,
      sourceUrl: "https://careers.techvn.vn/qa-intern",
    });
    expect(valid.success).toBe(true);

    expect(
      createJobApiSchema.safeParse({
        title: "",
        company: "TechVN",
        major: "CNTT",
        schedule: "Thứ 3",
      }).success,
    ).toBe(false);

    expect(
      createJobApiSchema.safeParse({
        title: "QA",
        company: "TechVN",
        major: "CNTT",
        schedule: "Thứ 3",
        sourceUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);

    expect(
      createJobApiSchema.safeParse({
        title: "QA",
        company: "TechVN",
        major: "CNTT",
        schedule: "Thứ 3",
        sessionsPerWeek: 9,
      }).success,
    ).toBe(false);
  });

  it("phát hiện trùng lặp JD theo tên vị trí + doanh nghiệp hoặc URL nguồn", () => {
    const dupByTitle = findDuplicateJob(commonDemoJobs, {
      title: "  thực tập sinh frontend ",
      company: "STUDIO MÂY",
    });
    expect(dupByTitle?.id).toBe("frontend-demo");

    const dupByUrl = findDuplicateJob(commonDemoJobs, {
      title: "Frontend Developer Intern",
      company: "Khác",
      sourceUrl: "https://example.com/jobs/studio-may-frontend/",
    });
    expect(dupByUrl?.id).toBe("frontend-demo");

    const unique = findDuplicateJob(commonDemoJobs, {
      title: "Thực tập sinh Mobile Flutter",
      company: "AppViet",
      sourceUrl: "https://example.com/jobs/appviet-flutter",
    });
    expect(unique).toBeNull();
  });
});
