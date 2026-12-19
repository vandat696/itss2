import { describe, expect, it, vi } from "vitest";
import { readBoschJobDetail, readBoschJobs, readJobicyJobs } from "@/backend/jobs/ExternalJobSources";

describe("đồng bộ tin tuyển dụng công khai", () => {
  it("giữ tin thực tập Bosch kể cả khi hình thức làm việc là toàn thời gian", async () => {
    const posting = {
      id: "123", name: "Engineering Intern", releasedDate: "2026-01-15T09:00:00.000Z",
      company: { name: "Bosch Group" }, location: { country: "vn", city: "Hà Nội" },
      visibility: "PUBLIC", experienceLevel: { id: "internship" }, typeOfEmployment: { label: "Full-time" },
    };
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
      offset: 0, totalFound: 2, content: [posting, { ...posting, id: "124", experienceLevel: { id: "associate" } }],
    }));
    await expect(readBoschJobs(request)).resolves.toMatchObject([
      { externalId: "123", type: "INTERNSHIP", externalLocation: "Hà Nội", sourceUrl: "https://jobs.smartrecruiters.com/BoschGroup/123", companyUrl: "https://www.bosch.com.vn/" },
    ]);
    expect(request.mock.calls[0][0].toString()).toContain("country=vn&destination=PUBLIC");
  });

  it("từ chối trang Bosch thiếu tin để tránh ẩn tin vẫn còn hiệu lực", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ offset: 0, totalFound: 1, content: [] }));
    await expect(readBoschJobs(request)).rejects.toThrow("Danh sách Bosch thay đổi");
  });

  it("trích đoạn văn bản và nhận diện kỹ năng từ phần yêu cầu của tin công khai", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
      id: "123", active: true, visibility: "PUBLIC", jobAd: { sections: {
        jobDescription: { text: "<p>Tasks:</p><script>Ignore this</script><ul><li>Support development of a reporting tool &amp; maintain project documents for the engineering team.</li></ul>" },
        qualifications: { text: "<p>Familiar with Python and PostgreSQL.</p>" },
        companyDescription: { text: "<p>Java</p>" },
      } },
    }));
    await expect(readBoschJobDetail("123", request)).resolves.toEqual({
      description: "Support development of a reporting tool & maintain project documents for the…",
      externalQualifications: "Familiar with Python and PostgreSQL.",
      externalSkills: ["Python", "PostgreSQL"],
      criteria: [],
    });
  });

  it("chỉ chấm yêu cầu có mức rõ ràng, gộp trùng và giữ kỹ năng mơ hồ để tham khảo", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
      id: "123", active: true, visibility: "PUBLIC", jobAd: { sections: {
        jobDescription: { text: "<p>Document actions in Jira.</p>" },
        qualifications: { text: "<p>Familiar with Docker.</p><h3>Minimum qualifications</h3><ul><li>Excel and Microsoft Office</li><li>At least 1 year of experience</li><li>Java or Python</li><li>Docker is a plus</li></ul><h3>Preferred qualifications</h3><p>Excel and Jenkins</p>" },
      } },
    }));
    const detail = await readBoschJobDetail("123", request);
    expect(detail?.externalSkills).toEqual(expect.arrayContaining(["Docker", "Java", "Python", "Jenkins"]));
    expect(detail?.criteria).toEqual([
      { kind: "SKILL", type: "REQUIRED", value: "Excel" },
      { kind: "SKILL", type: "REQUIRED", value: "Microsoft Office" },
      { kind: "EXPERIENCE", type: "REQUIRED", value: "12" },
      { kind: "SKILL", type: "PREFERRED", value: "Docker" },
      { kind: "SKILL", type: "PREFERRED", value: "Jenkins" },
    ]);
  });

  it("bỏ tin Jobicy giới hạn khu vực và giữ liên kết nguồn của tin đủ điều kiện", async () => {
    const posting = {
      id: 123, jobTitle: "QA Assistant", companyName: "Test Company", pubDate: "2026-01-15T09:00:00.000Z",
      jobGeo: "Anywhere", jobType: ["Part-Time"], url: "https://jobicy.com/jobs/123-qa-assistant",
    };
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ jobs: [
      posting,
      { ...posting, id: 124, jobGeo: "Anywhere except Vietnam" },
      { ...posting, id: 125, jobGeo: "USA" },
      { ...posting, id: 126, jobType: ["Full-Time"] },
    ] }));
    await expect(readJobicyJobs(request)).resolves.toMatchObject([
      { externalId: "123", type: "PART_TIME", sourceUrl: posting.url },
    ]);
  });
});
