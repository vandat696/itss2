import type { PrismaClient } from "@prisma/client";
import { registerApiSchema } from "@/shared/auth/AuthRules";
import { hashPassword, verifyPassword } from "./Password";

export function readDemoAccount() {
  const email = process.env.MICHII_DEMO_EMAIL;
  const password = process.env.MICHII_DEMO_PASSWORD;
  const parsed = registerApiSchema.safeParse({ name: "Sinh viên Demo", email, password });
  return parsed.success ? parsed.data : null;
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
