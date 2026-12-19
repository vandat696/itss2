import { expect, test } from "@playwright/test";
import { signUpTestUser } from "./AuthHelper";

test("thêm kỹ năng tự chọn, theo dõi nhánh nét đứt và nối vào mạch chính", async ({ page }) => {
  await signUpTestUser(page);
  await page.goto("/journeys");
  await page.getByRole("link", { name: "Chọn kỹ năng để học" }).click();
  await page.getByLabel("Kỹ năng muốn học").fill("Playwright");
  await page.getByLabel("Ngày dự kiến hoàn thành").fill("2030-06-15");
  await page.getByRole("button", { name: "Bắt đầu học" }).click();

  const branch = page.locator("li[data-learning]").filter({ hasText: "Playwright" });
  await expect(branch).toContainText("Đang học");
  await expect(branch).toContainText(/Dự kiến hoàn thành.*2030/);
  await expect(page.locator("#experience-latest > .lesson-stop")).toContainText("Điểm xuất phát");
  expect(await branch.evaluate(node => getComputedStyle(node, "::after").borderLeftStyle)).toBe("dashed");
  const branchId = await branch.getAttribute("data-experience-node");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator("body").evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goto("/journey#record-growth");
  await page.getByLabel("Tiêu đề thành quả").fill("Hoàn thành bài thực hành khác");
  await page.getByLabel("Kiến thức đã học được").fill("Đã ghi lại các bước thực hành.");
  await page.getByRole("button", { name: "Lưu vào Timeline phát triển" }).click();
  await expect(page).toHaveURL(/#growth-timeline$/);
  await page.goto("/journeys");
  await branch.getByRole("link").click();
  await page.getByLabel("Điều đã học").fill("Đã viết một kịch bản kiểm thử trình duyệt.");
  await page.getByRole("button", { name: "Hoàn thành và lưu ghi nhận" }).click();

  await expect(branch).toHaveAttribute("data-experience-node", branchId!);
  await expect(branch).toHaveAttribute("data-learning", "completed");
  await expect(branch).toContainText("Đã học");
  const completed = page.locator('#experience-latest[data-kind="completed"]');
  await expect(completed).toContainText("Playwright");
  expect(await completed.evaluate(node => getComputedStyle(node, "::after").borderLeftStyle)).toBe("solid");
  const destinationId = await completed.getAttribute("data-experience-node");
  const connection = page.locator(`.learning-connections path[data-from="${branchId}"][data-to="${destinationId}"]`);
  await expect(connection).toHaveAttribute("d", /^M .* V .* H /);
  await page.reload();
  await expect(completed).toContainText("Bạn đang ở đây");
  await expect(branch).toHaveCount(1);
  await expect(connection).toHaveCount(1);
});
