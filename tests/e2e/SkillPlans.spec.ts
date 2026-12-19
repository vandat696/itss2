import { expect, test } from "@playwright/test";
import { signUpTestUser } from "./AuthHelper";

test("kỹ năng tự chọn có nhánh học và nối vào mạch chính khi hoàn thành", async ({ page }) => {
  await signUpTestUser(page);
  await page.goto("/journeys");
  await page.getByRole("link", { name: "Chọn kỹ năng để học" }).click();
  await page.getByLabel("Kỹ năng muốn học").fill("Playwright");
  await page.getByLabel("Ngày dự kiến hoàn thành").fill("2030-06-15");
  await page.getByRole("button", { name: "Bắt đầu học" }).click();

  await expect(page).toHaveURL(/\/journeys#learning-latest$/);
  const branch = page.locator('[data-learning="pending"] > .lesson-stop').filter({ hasText: "Playwright" });
  await expect(branch).toContainText("Đang học");
  await branch.click();
  await page.getByLabel("Điều đã học").fill("Đã viết một kịch bản kiểm thử trình duyệt.");
  await page.getByRole("button", { name: "Hoàn thành và lưu ghi nhận" }).click();
  await expect(page).toHaveURL(/\/journeys#experience-latest$/);
  await page.goto("/journey");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(page.locator("main form")).toHaveCount(0);
  await page.goto("/journeys");
  await expect(page.locator('[data-kind="origin"] > .lesson-stop')).toContainText("Điểm xuất phát");
  await expect(page.locator('[data-learning="completed"] > .lesson-stop')).toContainText("Playwright");
  await expect(page.locator('[data-kind="completed"] > .lesson-stop')).toContainText("Playwright");
  await expect(page.locator('.learning-connections path')).toHaveCount(1);
});
