import { expect, test } from "@playwright/test";
import { packEntries } from "../../shared/profile/ProfileEntries";
import { signUpTestUser } from "./AuthHelper";

test("xuất hồ sơ đã lưu mới nhất và tạo bản PDF riêng của tài khoản", async ({ page }, testInfo) => {
  await page.goto("/profile/export");
  await expect(page).toHaveURL(/\/login\?next=/);
  await signUpTestUser(page, { name: "Trần Minh Anh" });
  await page.goto("/profile");
  await expect(page.getByRole("link", { name: "Xuất hồ sơ" })).toHaveCount(0);

  const profile = {
    major: "Kỹ thuật phần mềm", year: "Năm 3", skills: ["HTML"], months: 6,
    experience: "Đã thực tập phát triển giao diện web.",
    projects: packEntries([{ title: "Quản lý lịch học", description: "Xây dựng giao diện tiếng Việt và viết kiểm thử.", category: "", git: "https://example.com/project" }]),
    weeklySessions: 3, availability: [{ day: 2, start: "09:00", end: "12:00" }],
  };
  await expect(await page.request.post("/api/profile", { data: profile })).toBeOK();
  await page.goto("/profile/export");
  const sheet = page.getByRole("article", { name: "Hồ sơ năng lực" });
  await expect(sheet).toContainText("HTML");

  await expect(await page.request.put("/api/profile", { data: {
    ...profile, skills: ["TypeScript"], skillRatings: [{ name: "TypeScript", level: "Khá" }],
  } })).toBeOK();
  await page.goto("/profile");
  await page.getByRole("link", { name: "Xuất hồ sơ" }).click();
  await expect(sheet.getByRole("heading", { name: "Trần Minh Anh" })).toBeVisible();
  await expect(sheet).toContainText("TypeScript · Khá");
  await expect(sheet).not.toContainText("HTML");
  await expect(sheet).toContainText("Đã thực tập phát triển giao diện web.");
  await expect(sheet.getByRole("link", { name: "https://example.com/project" })).toBeVisible();
  await expect(sheet).toContainText("09:00 - 12:00");

  await page.evaluate(() => { window.print = () => { document.documentElement.dataset.printRequested = "true"; }; });
  await page.getByRole("button", { name: "Lưu PDF" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-print-requested", "true");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Lưu PDF" })).toBeHidden();
  await expect(page.locator(".topbar")).toBeHidden();
  await page.pdf({ path: testInfo.outputPath("profile-export.pdf"), preferCSSPageSize: true });

  await page.emulateMedia({ media: "screen" });
  await page.setViewportSize({ width: 360, height: 800 });
  for (const [locale, label] of [["en", "Save as PDF"], ["ja", "PDFとして保存"]]) {
    await page.context().addCookies([{ name: "michii_locale", value: locale, url: new URL(page.url()).origin }]);
    await page.reload();
    await expect(page.getByRole("button", { name: label })).toBeVisible();
    await expect(page.locator(".profile-export-sheet")).toContainText("TypeScript");
    expect(await page.locator("body").evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(360);
  }
});
