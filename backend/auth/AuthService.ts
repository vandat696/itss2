import { Prisma } from "@prisma/client";
import { db } from "@/backend/database/PrismaClient";
import { ApiError } from "@/backend/http/JsonApi";
import { validate } from "@/shared/FormValidation";
import { loginSchema, registerApiSchema, registerSchema } from "@/shared/auth/AuthRules";
import { hashPassword, verifyPassword } from "./Password";
import { createSession, type AuthUser } from "./Session";

const DUMMY_HASH = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;

export async function registerUser(input: unknown, options?: { requireConfirm?: boolean }): Promise<AuthUser> {
  const data = options?.requireConfirm
    ? validate(registerSchema, input)
    : validate(registerApiSchema, input);

  const existing = await db.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });
  if (existing) {
    throw new ApiError("Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.", 409);
  }

  const passwordHash = await hashPassword(data.password);
  let user: AuthUser;
  try {
    user = await db.user.create({
      data: {
        email: data.email,
        name: data.name,
        passwordHash,
      },
      select: { id: true, email: true, name: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError("Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.", 409);
    }
    throw error;
  }

  await createSession(user.id);
  return user;
}

export async function loginUser(input: unknown): Promise<AuthUser> {
  const data = validate(loginSchema, input);
  const user = await db.user.findUnique({
    where: { email: data.email },
    select: { id: true, email: true, name: true, passwordHash: true },
  });

  const valid = await verifyPassword(data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    throw new ApiError("Email hoặc mật khẩu không đúng.", 401);
  }

  await createSession(user.id);
  return { id: user.id, email: user.email, name: user.name };
}
