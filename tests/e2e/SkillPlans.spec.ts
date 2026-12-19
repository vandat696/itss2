import { expect, test } from "@playwright/test";
import { signUpTestUser } from "./AuthHelper";

test("kỹ năng tự chọn và ghi nhận cá nhân không tạo node nhiệm vụ đã nhận", async ({ page }) => {
  await signUpTestUser(page);
  await page.goto("/journeys");
  await page.getByRole("link", { name: "Chọn kỹ năng để học" }).click();
  await page.getByLabel("Kỹ năng muốn học").fill("Playwright");
  await page.getByLabel("Ngày dự kiến hoàn thành").fill("2030-06-15");
  await page.getByRole("button", { name: "Bắt đầu học" }).click();

  await expect(page).toHaveURL(/\/milestones\/[^/]+$/);
  await page.getByLabel("Điều đã học").fill("Đã viết một kịch bản kiểm thử trình duyệt.");
  await page.getByRole("button", { name: "Hoàn thành và lưu ghi nhận" }).click();
  await expect(page).toHaveURL(/\/milestones$/);
  await page.goto("/journey");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(page.locator("main form")).toHaveCount(0);
  await page.goto("/journeys");
  await expect(page.locator(".lesson-node")).toHaveCount(1);
  await expect(page.locator('[data-kind="origin"]')).toHaveText("Điểm xuất phát");
  await expect(page.getByText("Bạn chưa nhận nhiệm vụ nào.")).toBeVisible();
});
