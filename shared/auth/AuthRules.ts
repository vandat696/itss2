import { z } from "zod";

export const SESSION_COOKIE_NAME = "michii_session";

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

const emailField = z
  .string()
  .transform(normalizeEmail)
  .pipe(z.email("Hãy nhập địa chỉ email hợp lệ.").max(254, "Email quá dài."));

const passwordField = z
  .string()
  .min(8, "Mật khẩu cần có ít nhất 8 ký tự.")
  .max(128, "Mật khẩu tối đa 128 ký tự.");

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Họ tên cần có ít nhất 2 ký tự.")
      .max(80, "Họ tên tối đa 80 ký tự."),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu xác nhận không khớp.",
  });

export const registerApiSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Họ tên cần có ít nhất 2 ký tự.")
    .max(80, "Họ tên tối đa 80 ký tự."),
  email: emailField,
  password: passwordField,
  confirmPassword: z.string().optional(),
}).refine((data) => data.confirmPassword === undefined || data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "Mật khẩu xác nhận không khớp.",
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Hãy nhập mật khẩu.").max(128, "Mật khẩu quá dài."),
});

export function sanitizeNextPath(raw: string | null | undefined, fallback = "/journey") {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (
    trimmed === "/login" ||
    trimmed.startsWith("/login?") ||
    trimmed === "/register" ||
    trimmed.startsWith("/register?") ||
    trimmed.startsWith("/api/")
  ) {
    return fallback;
  }
  return trimmed;
}
