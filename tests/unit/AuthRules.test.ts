import { describe, expect, it } from "vitest";
import { loginSchema, normalizeEmail, registerSchema, sanitizeNextPath } from "@/shared/auth/AuthRules";

describe("AuthRules", () => {
  it("chuẩn hóa email về chữ thường và bỏ khoảng trắng thừa", () => {
    expect(normalizeEmail("  Student.One@Example.COM  ")).toBe("student.one@example.com");
  });

  it("chấp nhận dữ liệu đăng ký hợp lệ và từ chối mật khẩu không khớp hoặc quá ngắn", () => {
    const ok = registerSchema.safeParse({
      name: "Nguyễn Văn A",
      email: "  A@Example.com ",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBe("a@example.com");
      expect(ok.data.name).toBe("Nguyễn Văn A");
    }

    const mismatch = registerSchema.safeParse({
      name: "Nguyễn Văn A",
      email: "a@example.com",
      password: "Password123",
      confirmPassword: "Password456",
    });
    expect(mismatch.success).toBe(false);

    const shortPw = registerSchema.safeParse({
      name: "Nguyễn Văn A",
      email: "a@example.com",
      password: "short",
      confirmPassword: "short",
    });
    expect(shortPw.success).toBe(false);
  });

  it("validate dữ liệu đăng nhập", () => {
    expect(loginSchema.safeParse({ email: "user@test.com", password: "secret" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "invalid-email", password: "secret" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "user@test.com", password: "" }).success).toBe(false);
  });

  it("chặn open-redirect và chỉ giữ đường dẫn nội bộ hợp lệ trong sanitizeNextPath", () => {
    expect(sanitizeNextPath("/profile")).toBe("/profile");
    expect(sanitizeNextPath("/jobs/frontend-demo/match?saved=1")).toBe("/jobs/frontend-demo/match?saved=1");
    expect(sanitizeNextPath("//evil.com/phish")).toBe("/journey");
    expect(sanitizeNextPath("https://evil.com")).toBe("/journey");
    expect(sanitizeNextPath("/login")).toBe("/journey");
    expect(sanitizeNextPath("/register?next=/profile")).toBe("/journey");
    expect(sanitizeNextPath("/api/profile")).toBe("/journey");
    expect(sanitizeNextPath(undefined, "/profile")).toBe("/profile");
  });
});
