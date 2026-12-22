import { randomBytes } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { FormError } from "@/shared/FormValidation";
import { registerApiSchema } from "@/shared/auth/AuthRules";
import { packEntries } from "@/shared/profile/ProfileEntries";
import { hashPassword, verifyPassword } from "./Password";
import type { AuthUser } from "./Session";

export const DEFAULT_DEMO_ACCOUNT_EMAIL = "demo@michii.app";
export const DEFAULT_DEMO_ACCOUNT_NAME = "Sinh viên Trải nghiệm";

export const demoProfileSeed = {
  major: "Công nghệ thông tin",
  year: "Năm 3",
  skills: ["HTML", "CSS", "JavaScript", "Git", "SQL"],
  skillRatings: [
    { name: "HTML", level: "Khá" as const },
    { name: "CSS", level: "Khá" as const },
    { name: "JavaScript", level: "Khá" as const },
    { name: "Git", level: "Cơ bản" as const },
    { name: "SQL", level: "Cơ bản" as const },
  ],
  experience: packEntries([
    {
      title: "Hỗ trợ phòng máy tính sinh viên",
      category: "Bán thời gian",
      description: "Hỗ trợ cài đặt môi trường lập trình và hướng dẫn sinh viên năm nhất dùng Git cơ bản.",
      git: "",
    },
  ]),
  months: 4,
  projects: packEntries([
    {
      title: "Ứng dụng quản lý lịch học cá nhân",
      category: "",
      description: "Xây dựng giao diện web bằng HTML, CSS, JavaScript và lưu dữ liệu bài tập theo tuần.",
      git: "",
    },
  ]),
  availability: [
    { day: 2, start: "08:30", end: "12:30" },
    { day: 4, start: "13:30", end: "17:30" },
    { day: 6, start: "08:30", end: "12:30" },
  ],
  classSchedule: [
    { day: 3, start: "08:00", end: "11:30" },
    { day: 5, start: "13:30", end: "16:30" },
  ],
  weeklySessions: 3,
};

export function readDemoAccount() {
  const email = process.env.MICHII_DEMO_EMAIL;
  const password = process.env.MICHII_DEMO_PASSWORD;
  const parsed = registerApiSchema.safeParse({ name: "Sinh viên Demo", email, password });
  return parsed.success ? parsed.data : null;
}

export async function ensureDemoUser(db: PrismaClient): Promise<AuthUser> {
  const configured = readDemoAccount();
  if (configured) {
    const { email, name, password } = configured;
    const user = await db.user.upsert({
      where: { email },
      create: { email, name, passwordHash: await hashPassword(password) },
      update: {},
      select: { id: true, email: true, name: true, passwordHash: true },
    });
    if (!await verifyPassword(password, user.passwordHash)) {
      throw new FormError("Email demo đã thuộc một tài khoản khác. Hãy chọn MICHII_DEMO_EMAIL mới.");
    }
    return { id: user.id, email: user.email, name: user.name };
  }

  const existing = await db.user.findUnique({
    where: { email: DEFAULT_DEMO_ACCOUNT_EMAIL },
    select: { id: true, email: true, name: true },
  });
  if (existing) return existing;

  try {
    return await db.user.create({
      data: {
        email: DEFAULT_DEMO_ACCOUNT_EMAIL,
        name: DEFAULT_DEMO_ACCOUNT_NAME,
        passwordHash: await hashPassword(randomBytes(24).toString("base64url")),
      },
      select: { id: true, email: true, name: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const created = await db.user.findUnique({
        where: { email: DEFAULT_DEMO_ACCOUNT_EMAIL },
        select: { id: true, email: true, name: true },
      });
      if (created) return created;
    }
    throw error;
  }
}

export async function seedDemoAccount(db: PrismaClient, required: boolean) {
  const account = readDemoAccount();
  if (!account) {
    if (required || process.env.MICHII_DEMO_EMAIL || process.env.MICHII_DEMO_PASSWORD) {
      throw new Error("Hãy đặt MICHII_DEMO_EMAIL hợp lệ và MICHII_DEMO_PASSWORD từ 8 đến 128 ký tự trong .env.");
    }
    return;
  }

  const { email, name, password } = account;
  const user = await db.user.upsert({
    where: { email },
    create: { email, name, passwordHash: await hashPassword(password) },
    update: {},
    select: { passwordHash: true },
  });
  if (!await verifyPassword(password, user.passwordHash)) {
    throw new Error("Email demo đã thuộc một tài khoản khác. Hãy chọn MICHII_DEMO_EMAIL mới.");
  }
  console.log(`Tài khoản demo đã sẵn sàng (${email}).`);
}
