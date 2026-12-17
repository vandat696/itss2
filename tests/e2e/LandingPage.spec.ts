import { expect, test } from "@playwright/test";
import { signUpTestUser } from "./AuthHelper";

test("UI Michii mới nối với ứng dụng và giữ bản trải nghiệm mẫu", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/gioi-thieu");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Đi từng bước nhỏ.");
  await expect(page.locator(".topbar")).toHaveCount(0);
  await expect(page.locator(".header")).toBeVisible();
  await expect(page.getByRole("link", { name: "Theo dõi các đơn đã nộp" })).toHaveAttribute("href", "/applications");
  await expect(page.getByText(/Đơn được lưu trong PostgreSQL/)).toBeVisible();
  await page.getByRole("button", { name: "Xem bản mẫu nhanh" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Xem bản mẫu nhanh" })).toBeFocused();
  const tabs = page.getByRole("tablist", { name: "Các bước trải nghiệm" });
  await tabs.getByRole("tab").first().press("ArrowRight");
  await expect(tabs.getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true");
  await signUpTestUser(page);
  await page.getByRole("link", { name: "Bắt đầu hành trình", exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole("link", { name: "Tải CV lên", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Giới thiệu Michii", exact: true }).click();
  await expect(page).toHaveURL(/\/gioi-thieu$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Đi từng bước nhỏ.");
  expect(errors).toEqual([]);
});

test("menu di động và tài nguyên landing hoạt động ở 360px", async ({ page, request }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/gioi-thieu");
  await page.getByRole("button", { name: "Mở menu" }).click();
  const menu = page.getByRole("navigation", { name: "Điều hướng di động" });
  await expect(menu).toBeVisible();
  await expect(page.getByRole("button", { name: "Đóng menu" })).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  const toggle = page.getByRole("button", { name: "Mở menu" });
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await menu.getByRole("link", { name: "Vì sao Michii?" }).click();
  await expect(menu).not.toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(360);
  for (const path of ["LandingStyles.css", "LandingInteractions.js", "assets/MichiiFavicon.svg", "assets/NotoSansVietnameseRegular.woff"]) {
    expect((await request.get(`/landing/${path}`)).status()).toBe(200);
  }
});

test("bản mẫu thông báo đúng khi mở lại cột mốc đã hoàn thành hoặc đổi công việc", async ({ page }) => {
  await page.goto("/gioi-thieu");
  await page.getByRole("button", { name: "Xem bản mẫu nhanh" }).click();
  const dialog = page.getByRole("dialog");
  const status = dialog.getByRole("status");
  const create = dialog.getByRole("button", { name: "Tạo cột mốc cải thiện" });
  const back = dialog.getByRole("button", { name: "Xem lại đối chiếu" });
  await dialog.getByRole("button", { name: "Khám phá độ phù hợp" }).click();
  await create.click();
  await expect(status).toContainText("thử đánh dấu hoàn thành");
  await dialog.getByRole("button", { name: "Hoàn thành & ghi nhận" }).click();
  await back.click();
  await create.click();
  await expect(status).toContainText("đã hoàn thành");
  await expect(status).not.toContainText("thử đánh dấu");
  await expect(dialog.getByText("1 / 1 hoàn thành")).toBeVisible();
  await back.click();
  await dialog.getByRole("combobox").selectOption("backend");
  await create.click();
  await expect(status).toContainText("thử đánh dấu hoàn thành");
  await expect(dialog.getByText("0 / 1 hoàn thành")).toBeVisible();
});
