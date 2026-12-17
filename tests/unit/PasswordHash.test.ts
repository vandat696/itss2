import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/backend/auth/Password";

describe("Password hashing", () => {
  it("tạo hash khác nhau cho cùng mật khẩu nhờ salt ngẫu nhiên và xác thực chính xác", async () => {
    const hash1 = await hashPassword("MatKhauAnToan123");
    const hash2 = await hashPassword("MatKhauAnToan123");

    expect(hash1).not.toBe(hash2);
    expect(hash1.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("MatKhauAnToan123", hash1)).toBe(true);
    expect(await verifyPassword("MatKhauAnToan123", hash2)).toBe(true);
    expect(await verifyPassword("SaiMatKhau", hash1)).toBe(false);
  });

  it("trả về false với hash hỏng hoặc tài khoản disabled", async () => {
    expect(await verifyPassword("anything", "disabled")).toBe(false);
    expect(await verifyPassword("anything", "scrypt$short$bad")).toBe(false);
    expect(await verifyPassword("anything", "")).toBe(false);
  });
});
