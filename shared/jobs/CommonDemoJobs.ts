import { z } from "zod";
import { long, required, short } from "@/shared/FormValidation";
import { criteria, isSessionCount, normalize, parseSlot, requirementTypes } from "@/shared/matching/JobMatchingRules";
import { jobTypes } from "@/shared/jobs/JobTypes";

export type DemoJobSeed = {
  id: string;
  title: string;
  company: string;
  major: string;
  type: (typeof jobTypes)[number];
  description: string;
  jdText: string;
  schedule: string;
  sessionsPerWeek: number | null;
  experience: string;
  sourceUrl: string;
  criteria: ReadonlyArray<
    readonly [
      type: (typeof requirementTypes)[number],
      kind: (typeof criteria)[number],
      value: string,
      sourceText?: string,
    ]
  >;
};

export const commonDemoJobs: ReadonlyArray<DemoJobSeed> = [
  {
    id: "frontend-demo",
    title: "Thực tập sinh Frontend",
    company: "Studio Mây",
    major: "Công nghệ thông tin",
    type: "INTERNSHIP",
    description:
      "Cùng nhóm sản phẩm xây dựng giao diện web, sửa lỗi và tham gia review code. Có người hướng dẫn trong quá trình thực tập.",
    jdText:
      "Yêu cầu bắt buộc:\n- Nắm vững HTML\n- Thứ 2 09:00-12:00 (tối thiểu 3 buổi/tuần)\nƯu tiên:\n- Biết React\nCần xác nhận:\n- Có thể làm việc từ xa trong tuần thi?",
    schedule: "Thứ 2, 09:00–12:00 (3 buổi/tuần)",
    sessionsPerWeek: 3,
    experience: "Ưu tiên đã từng làm dự án web.",
    sourceUrl: "https://example.com/jobs/studio-may-frontend",
    criteria: [
      ["REQUIRED", "SKILL", "HTML", "- Nắm vững HTML"],
      ["REQUIRED", "AVAILABILITY", "2 09:00-12:00", "- Thứ 2 09:00-12:00 (tối thiểu 3 buổi/tuần)"],
      ["PREFERRED", "SKILL", "React", "- Biết React"],
      ["UNCLEAR", "OTHER", "Có thể làm việc từ xa trong tuần thi?", "- Có thể làm việc từ xa trong tuần thi?"],
    ],
  },
  {
    id: "ict-demo",
    title: "Cộng tác viên hỗ trợ IT",
    company: "Kết Nối Lab",
    major: "ICT",
    type: "PART_TIME",
    description: "Hỗ trợ thiết lập máy tính, kiểm tra kết nối mạng và ghi nhận các yêu cầu hỗ trợ.",
    jdText:
      "Yêu cầu bắt buộc:\n- Kiến thức Mạng máy tính cơ bản\n- Làm việc Thứ 7 08:00-12:00 (2 buổi/tuần)\nƯu tiên:\n- Biết Linux",
    schedule: "Thứ 7, 08:00–12:00 (2 buổi/tuần)",
    sessionsPerWeek: 2,
    experience: "Không yêu cầu kinh nghiệm.",
    sourceUrl: "https://example.com/jobs/ket-noi-lab-it-support",
    criteria: [
      ["REQUIRED", "SKILL", "Mạng máy tính", "- Kiến thức Mạng máy tính cơ bản"],
      ["REQUIRED", "AVAILABILITY", "7 08:00-12:00", "- Làm việc Thứ 7 08:00-12:00 (2 buổi/tuần)"],
      ["PREFERRED", "SKILL", "Linux", "- Biết Linux"],
    ],
  },
  {
    id: "automation-demo",
    title: "Thực tập sinh Tự động hóa",
    company: "Xưởng Mạch",
    major: "Tự động hóa",
    type: "INTERNSHIP",
    description: "Đọc sơ đồ, hỗ trợ kiểm thử và ghi lại kết quả cho các mô hình điều khiển.",
    jdText:
      "Yêu cầu bắt buộc:\n- Biết lập trình PLC\nƯu tiên:\n- Chuyên ngành Tự động hóa\n- Tối thiểu 3 tháng kinh nghiệm làm đồ án\nCần xác nhận:\n- Ca làm cố định hay linh hoạt?",
    schedule: "Trao đổi theo lịch học",
    sessionsPerWeek: null,
    experience: "Ưu tiên có kinh nghiệm làm đồ án.",
    sourceUrl: "https://example.com/jobs/xuong-mach-automation",
    criteria: [
      ["REQUIRED", "SKILL", "PLC", "- Biết lập trình PLC"],
      ["PREFERRED", "MAJOR", "Tự động hóa", "- Chuyên ngành Tự động hóa"],
      ["PREFERRED", "EXPERIENCE", "3", "- Tối thiểu 3 tháng kinh nghiệm làm đồ án"],
      ["UNCLEAR", "OTHER", "Ca làm cố định hay linh hoạt?", "- Ca làm cố định hay linh hoạt?"],
    ],
  },
  {
    id: "backend-demo",
    title: "Thực tập sinh Backend Node.js",
    company: "DataViet Tech",
    major: "Công nghệ thông tin",
    type: "INTERNSHIP",
    description:
      "Phát triển REST API, viết unit test và tối ưu truy vấn cơ sở dữ liệu cùng nhóm kỹ sư backend.",
    jdText:
      "Yêu cầu bắt buộc:\n- Biết Node.js và Git\n- Làm việc Thứ 4 13:30-17:30 (tối thiểu 3 buổi/tuần)\nƯu tiên:\n- Biết PostgreSQL hoặc TypeScript",
    schedule: "Thứ 4, 13:30–17:30 (3 buổi/tuần)",
    sessionsPerWeek: 3,
    experience: "Ưu tiên có đồ án API cá nhân.",
    sourceUrl: "https://example.com/jobs/dataviet-backend-nodejs",
    criteria: [
      ["REQUIRED", "SKILL", "Node.js", "- Biết Node.js và Git"],
      ["REQUIRED", "SKILL", "Git", "- Biết Node.js và Git"],
      ["REQUIRED", "AVAILABILITY", "4 13:30-17:30", "- Làm việc Thứ 4 13:30-17:30 (tối thiểu 3 buổi/tuần)"],
      ["PREFERRED", "SKILL", "PostgreSQL", "- Biết PostgreSQL hoặc TypeScript"],
      ["PREFERRED", "SKILL", "TypeScript", "- Biết PostgreSQL hoặc TypeScript"],
    ],
  },
  {
    id: "data-demo",
    title: "Thực tập sinh Phân tích dữ liệu",
    company: "InsightHub",
    major: "Khoa học dữ liệu",
    type: "PART_TIME",
    description:
      "Làm sạch dữ liệu khảo sát, tổng hợp bảng báo cáo tuần và hỗ trợ trực quan hóa chỉ số sản phẩm.",
    jdText:
      "Yêu cầu bắt buộc:\n- Sử dụng SQL và Excel\n- Thứ 3 14:00-17:00 (tối thiểu 2 buổi/tuần)\nƯu tiên:\n- Biết Python\nCần xác nhận:\n- Có hỗ trợ xoay ca trong kỳ thi cuối kỳ không?",
    schedule: "Thứ 3, 14:00–17:00 (2 buổi/tuần)",
    sessionsPerWeek: 2,
    experience: "Không yêu cầu kinh nghiệm làm việc trước đó.",
    sourceUrl: "https://example.com/jobs/insighthub-data-intern",
    criteria: [
      ["REQUIRED", "SKILL", "SQL", "- Sử dụng SQL và Excel"],
      ["REQUIRED", "SKILL", "Excel", "- Sử dụng SQL và Excel"],
      ["REQUIRED", "AVAILABILITY", "3 14:00-17:00", "- Thứ 3 14:00-17:00 (tối thiểu 2 buổi/tuần)"],
      ["PREFERRED", "SKILL", "Python", "- Biết Python"],
      ["UNCLEAR", "OTHER", "Có hỗ trợ xoay ca trong kỳ thi cuối kỳ không?", "- Có hỗ trợ xoay ca trong kỳ thi cuối kỳ không?"],
    ],
  },
];

const httpUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    "URL nguồn tin tuyển dụng phải có định dạng http:// hoặc https:// hợp lệ.",
  )
  .refine((value) => value.length <= 2048, "URL tối đa 2048 ký tự.");

const apiRequirementSchema = z
  .object({
    type: z.enum(requirementTypes),
    kind: z.enum(criteria),
    value: required("Nội dung tiêu chí không được để trống."),
    sourceText: z.string().trim().max(1000).optional().default(""),
    reviewed: z.boolean().optional().default(false),
  })
  .superRefine((item, context) => {
    if (item.type === "UNCLEAR") return;
    if (item.kind === "AVAILABILITY" && !parseSlot(item.value)) {
      context.addIssue({
        code: "custom",
        message: "Lịch làm việc cần có dạng 2 09:00-12:00 (2–8, với 8 là Chủ nhật).",
      });
    }
    if (item.kind === "EXPERIENCE" && !/^\d{1,3}$/.test(item.value)) {
      context.addIssue({
        code: "custom",
        message: "Kinh nghiệm cần là số tháng nguyên từ 0 đến 999.",
      });
    }
    if (item.kind === "SESSIONS" && !isSessionCount(item.value)) {
      context.addIssue({
        code: "custom",
        message: "Số buổi mỗi tuần cần là số nguyên từ 1 đến 7.",
      });
    }
  });

export const createJobApiSchema = z.object({
  title: required("Hãy nhập tên vị trí tuyển dụng."),
  company: required("Hãy nhập tên doanh nghiệp."),
  major: required("Hãy nhập ngành/chuyên ngành liên quan."),
  type: z.enum(jobTypes).default("INTERNSHIP"),
  description: long.optional().default(""),
  jdText: z.string().max(20_000, "Nội dung JD tối đa 20.000 ký tự.").optional().default(""),
  schedule: required("Hãy nhập lịch làm việc hoặc ghi 'Trao đổi theo lịch học'."),
  sessionsPerWeek: z
    .number()
    .int("Số buổi yêu cầu phải là số nguyên từ 0 đến 7.")
    .min(0, "Số buổi yêu cầu phải từ 0 đến 7.")
    .max(7, "Số buổi yêu cầu phải từ 0 đến 7.")
    .nullable()
    .optional()
    .default(null),
  experience: short.optional().default(""),
  sourceUrl: httpUrlSchema.optional().default(""),
  applyUrl: httpUrlSchema.optional().default(""),
  companyUrl: httpUrlSchema.optional().default(""),
  requirements: z.array(apiRequirementSchema).max(30).optional().default([]),
});

export type CreateJobApiInput = z.infer<typeof createJobApiSchema>;

export function normalizeUrlForDuplicateCheck(url: string | null | undefined): string {
  if (!url?.trim()) return "";
  try {
    const parsed = new URL(url.trim());
    const pathname = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.protocol}//${parsed.host.toLowerCase()}${pathname}${parsed.search}`;
  } catch {
    return url.trim().toLowerCase();
  }
}

export function findDuplicateJob<
  T extends { id?: string; title: string; company: string; sourceUrl?: string | null; applyUrl?: string | null },
>(
  existingJobs: ReadonlyArray<T>,
  candidate: { id?: string; title: string; company: string; sourceUrl?: string | null; applyUrl?: string | null },
): T | null {
  const targetTitle = normalize(candidate.title);
  const targetCompany = normalize(candidate.company);
  const targetSource = normalizeUrlForDuplicateCheck(candidate.sourceUrl || candidate.applyUrl);

  for (const existing of existingJobs) {
    if (candidate.id && existing.id === candidate.id) continue;
    if (normalize(existing.title) === targetTitle && normalize(existing.company) === targetCompany) {
      return existing;
    }
    const existingSource = normalizeUrlForDuplicateCheck(existing.sourceUrl || existing.applyUrl);
    if (targetSource && existingSource && targetSource === existingSource) {
      return existing;
    }
  }
  return null;
}
