// @vitest-environment jsdom

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import type { PrismaClient } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_DEMO_ACCOUNT_EMAIL,
  DEFAULT_DEMO_ACCOUNT_NAME,
  demoProfileSeed,
  ensureDemoUser,
} from "@/backend/auth/DemoAccount";
import { hashPassword } from "@/backend/auth/Password";
import { profileEntries, unpackEntries } from "@/shared/profile/ProfileEntries";
import { ratingsSchema } from "@/shared/profile/SkillRatings";
import { renderLocalized as render } from "./renderLocalized";

const loginActionMock = vi.fn<(state: unknown, form: FormData) => Promise<Record<string, never>>>(async () => ({}));
const loginDemoActionMock = vi.fn<(state: unknown, form: FormData) => Promise<Record<string, never>>>(async () => ({}));

vi.mock("@/backend/auth/AuthActions", () => ({
  loginAction: (state: unknown, form: FormData) => loginActionMock(state, form),
  loginDemoAction: (state: unknown, form: FormData) => loginDemoActionMock(state, form),
}));

import { LoginForm } from "@/frontend/features/auth/LoginForm";

afterEach(() => {
  cleanup();
  loginActionMock.mockClear();
  loginDemoActionMock.mockClear();
  delete process.env.MICHII_DEMO_EMAIL;
  delete process.env.MICHII_DEMO_PASSWORD;
});

describe("LoginForm nút đăng nhập tài khoản trải nghiệm", () => {
  it("hiển thị nút dùng thử và gửi loginDemoAction kèm nextPath mà không cần nhập email/mật khẩu", async () => {
    render(<LoginForm nextPath="/jobs/frontend-demo/match" />);

    expect(screen.getByRole("button", { name: "Đăng nhập" })).toBeTruthy();
    const demoButton = screen.getByRole("button", { name: "Dùng thử với tài khoản trải nghiệm" });
    fireEvent.click(demoButton);

    await waitFor(() => {
      expect(loginDemoActionMock).toHaveBeenCalledTimes(1);
    });
    const [, formData] = loginDemoActionMock.mock.calls[0];
    expect(formData.get("next")).toBe("/jobs/frontend-demo/match");
    expect(loginActionMock).not.toHaveBeenCalled();
  });

  it.each([
    ["en", "Try with demo account"],
    ["ja", "体験アカウントで試す"],
  ] as const)("hiển thị bản dịch nút trải nghiệm theo ngôn ngữ %s", (locale, label) => {
    render(<LoginForm nextPath="" />, undefined, locale);
    expect(screen.getByRole("button", { name: label })).toBeTruthy();
  });
});

describe("ensureDemoUser & demoProfileSeed", () => {
  it("hồ sơ mẫu cho tài khoản trải nghiệm có dữ liệu kỹ năng, kinh nghiệm và lịch rảnh hợp lệ", () => {
    expect(demoProfileSeed.skills.length).toBeGreaterThan(0);
    expect(ratingsSchema.safeParse(demoProfileSeed.skillRatings).success).toBe(true);
    expect(profileEntries.safeParse(demoProfileSeed.experience).success).toBe(true);
    expect(profileEntries.safeParse(demoProfileSeed.projects).success).toBe(true);
    expect(unpackEntries(demoProfileSeed.experience)).toHaveLength(1);
    expect(unpackEntries(demoProfileSeed.projects)).toHaveLength(1);
    expect(demoProfileSeed.availability.length).toBeGreaterThan(0);
  });

  it("tự tạo tài khoản trải nghiệm mặc định khi chưa cấu hình biến môi trường", async () => {
    const findUnique = vi.fn(async () => null);
    const create = vi.fn(async ({ data }: { data: { email: string; name: string } }) => ({
      id: "demo-user-1",
      email: data.email,
      name: data.name,
    }));
    const fakeDb = { user: { findUnique, create } } as unknown as PrismaClient;

    const user = await ensureDemoUser(fakeDb);
    expect(user).toEqual({
      id: "demo-user-1",
      email: DEFAULT_DEMO_ACCOUNT_EMAIL,
      name: DEFAULT_DEMO_ACCOUNT_NAME,
    });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("tái sử dụng tài khoản trải nghiệm mặc định nếu đã tồn tại", async () => {
    const existing = { id: "demo-user-existing", email: DEFAULT_DEMO_ACCOUNT_EMAIL, name: DEFAULT_DEMO_ACCOUNT_NAME };
    const findUnique = vi.fn(async () => existing);
    const create = vi.fn();
    const fakeDb = { user: { findUnique, create } } as unknown as PrismaClient;

    const user = await ensureDemoUser(fakeDb);
    expect(user).toEqual(existing);
    expect(create).not.toHaveBeenCalled();
  });

  it("ưu tiên tài khoản từ MICHII_DEMO_EMAIL / MICHII_DEMO_PASSWORD nếu đã cấu hình", async () => {
    process.env.MICHII_DEMO_EMAIL = "custom-demo@example.com";
    process.env.MICHII_DEMO_PASSWORD = "CustomDemoPassword123";
    const passwordHash = await hashPassword("CustomDemoPassword123");
    const upsert = vi.fn(async () => ({
      id: "custom-demo-id",
      email: "custom-demo@example.com",
      name: "Sinh viên Demo",
      passwordHash,
    }));
    const fakeDb = { user: { upsert } } as unknown as PrismaClient;

    const user = await ensureDemoUser(fakeDb);
    expect(user).toEqual({
      id: "custom-demo-id",
      email: "custom-demo@example.com",
      name: "Sinh viên Demo",
    });
    expect(upsert).toHaveBeenCalledTimes(1);
  });
});
