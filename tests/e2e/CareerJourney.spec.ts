import { expect, test, type Page } from "@playwright/test";
import { signUpTestUser } from "./AuthHelper";

test.beforeEach(async ({ page }) => {
  await signUpTestUser(page);
});

function cv(name: string) {
  return { name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\n%%EOF\n") };
}
async function upload(page: Page, name: string) {
  await page.locator('input[name="cv"]').setInputFiles(cv(name));
}

test("hồ sơ, JD, đối chiếu, cột mốc và lịch sử sau khi tải lại", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Michii/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tìm việc phù hợp với bạn");
  await page.getByRole("link", { name: "Kinh nghiệm", exact: true }).click();
  await page.getByRole("link", { name: "Tạo hồ sơ ban đầu", exact: true }).click();
  await expect(page).toHaveURL(/\/profile\?start=1$/);
  await expect(page.getByRole("heading", { name: "Tải CV của bạn" })).toBeVisible();
  await page.locator('input[name="cv"]').setInputFiles({ name: "bad.pdf", mimeType: "application/pdf", buffer: Buffer.from("invalid") });
  await page.getByRole("button", { name: "Xác nhận hồ sơ", exact: true }).click();
  await page.getByLabel("Chuyên ngành").fill("Công nghệ thông tin");
  await page.getByLabel("Kỹ năng").fill("HTML");
  await page.getByRole("button", { name: "Thêm khoảng giờ" }).click();
  await page.getByRole("button", { name: "Lưu điểm xuất phát" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "CV cần là tệp PDF hoặc DOCX hợp lệ" })).toBeVisible();
  await expect(page.getByLabel("Chuyên ngành")).toHaveValue("Công nghệ thông tin");
  await page.getByRole("button", { name: "Quay lại bước CV" }).click();
  await page.getByRole("button", { name: "Bỏ tệp đã chọn" }).click();
  await upload(page, "cv-khoi-dau.pdf");
  await page.getByRole("button", { name: "Xác nhận hồ sơ", exact: true }).click();
  await expect(page.getByLabel("Chuyên ngành")).toHaveValue("Công nghệ thông tin");
  await page.getByRole("button", { name: "Lưu điểm xuất phát" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Hồ sơ & CV" }).click();
  await expect(page.getByRole("link", { name: "Tải CV: cv-khoi-dau.pdf" })).toBeVisible();
  await page.getByRole("link", { name: "Kinh nghiệm", exact: true }).click();
  await page.getByRole("link", { name: "Nhật ký tiến bộ" }).click();
  await expect(page.locator(".timeline").getByText("CV: cv-khoi-dau.pdf", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Michii · Trang chủ" }).click();
  await page.getByRole("link", { name: "Nhập JD", exact: true }).click();
  await expect(page).toHaveURL(/\/jobs\?job=new$/);

  await page.getByRole("link", { name: "Về danh sách tuyển dụng" }).click();
  await page.getByRole("link", { name: /Thực tập sinh Frontend/ }).click();
  await page.getByRole("button", { name: /so sánh với hồ sơ/i }).click();
  await expect(page).toHaveURL(/\/jobs\/frontend-demo\/match$/);
  await expect(page.getByText("80%", { exact: true })).toBeVisible();
  await page.getByLabel("Mức đáp ứng cho HTML").selectOption("GAP");
  await page.getByRole("button", { name: "Lưu để xem sau" }).click();
  await expect(page.getByText("Yêu cầu bắt buộc cần bổ sung")).toBeVisible();
  await expect(page.getByText("40%", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Thêm vào hành trình" }).click();
  await page.getByLabel("Tên hành trình").fill("Lộ trình Frontend");
  await page.getByRole("button", { name: "Tạo hành trình" }).click();
  await expect(page.getByRole("heading", { name: "Lộ trình Frontend" })).toBeVisible();
  await page.getByRole("link", { name: "Thêm cột mốc gợi ý" }).click();
  await expect(page.getByLabel("Tên cột mốc")).toHaveValue("Bổ sung: HTML");
  await page.getByRole("link", { name: "Hủy", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Lộ trình Frontend" })).toBeVisible();
  await page.getByRole("link", { name: "Thêm cột mốc gợi ý" }).click();
  await page.getByLabel("Tên cột mốc").fill("Ôn HTML");
  await page.getByRole("button", { name: "Lưu cột mốc" }).click();
  await page.getByRole("link", { name: /Ôn HTML/ }).click();
  await page.getByLabel("Điều đã học").fill("Đã luyện thẻ HTML ngữ nghĩa.");
  await page.getByRole("button", { name: "Hoàn thành và lưu ghi nhận" }).click();
  await expect(page.getByText("1 / 1 cột mốc đã hoàn thành")).toBeVisible();
  await expect(page.getByText("Đã luyện thẻ HTML ngữ nghĩa.")).toBeVisible();
  const original = page.getByRole("link", { name: "Xem kết quả gốc" });
  await expect(original).toHaveAttribute("href", /\/jobs\/frontend-demo\/match\?assessment=/);
  const timeline = page.getByRole("region", { name: "Timeline thành quả phát triển" });

  await page.goto("/");
  await page.getByRole("link", { name: "Kinh nghiệm", exact: true }).click();
  await expect(page.getByRole("region", { name: "Hành trình của bạn" })).toContainText("1/1 cột mốc");
  await expect(page.getByText("Đã luyện thẻ HTML ngữ nghĩa.")).toBeVisible();
  await page.goto("/");
  await page.screenshot({ path: testInfo.outputPath("home-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: testInfo.outputPath("home-mobile.png"), fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole("link", { name: "Hồ sơ & CV", exact: true }).click();
  await upload(page, "cv-dau.pdf");
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Hồ sơ & CV" }).click();
  await expect(page.getByRole("link", { name: "Tải CV: cv-dau.pdf" })).toBeVisible();
  await page.getByRole("link", { name: "Kinh nghiệm", exact: true }).click();
  await page.getByRole("link", { name: "Nhật ký tiến bộ" }).click();
  await expect(page.locator(".timeline").getByText("CV: cv-dau.pdf", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Cập nhật hồ sơ" }).click();
  await page.getByLabel("Kỹ năng").fill("HTML, React");
  await upload(page, "cv-moi.pdf");
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(page.getByText("CV: cv-moi.pdf")).toBeVisible();
  await page.reload();
  await expect(timeline.getByText("Đã luyện thẻ HTML ngữ nghĩa.")).toBeVisible();
  await expect(page.getByText("CV: cv-moi.pdf")).toBeVisible();
  await page.getByRole("link", { name: /Phù hợp 40%/ }).click();
  await expect(page.getByText(/Hồ sơ hoặc yêu cầu tuyển dụng đã thay đổi sau lần đối chiếu này/)).toBeVisible();
  await page.getByRole("link", { name: "Xem kết quả hiện tại" }).click();
  await expect(page.getByText("100%", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Sửa yêu cầu tuyển dụng" }).click();
  await page.getByLabel("Nội dung yêu cầu").first().fill("TypeScript");
  await page.getByRole("checkbox", { name: "Đã kiểm tra tiêu chí 1", exact: true }).check();
  await page.getByRole("button", { name: "Xác nhận yêu cầu và xem mức độ phù hợp" }).click();
  await expect(page.getByText("60%", { exact: true })).toBeVisible();
  await expect(page.getByText("Yêu cầu bắt buộc cần bổ sung")).toBeVisible();
  await page.getByRole("link", { name: "Xem hành trình" }).click();
  await page.getByRole("link", { name: /Lộ trình Frontend/ }).click();
  await page.getByRole("link", { name: /Ôn HTML/ }).click();
  await page.getByLabel("Tên cột mốc").fill("Ôn HTML ngữ nghĩa");
  await page.getByRole("button", { name: "Lưu cột mốc" }).click();
  await page.getByRole("link", { name: /Ôn HTML ngữ nghĩa/ }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Xóa cột mốc" }).click();
  await expect(page.getByRole("heading", { name: "Lộ trình Frontend" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ôn HTML ngữ nghĩa/ })).toHaveCount(0);
  await page.goto("/journey");
  await expect(timeline.getByText("Đã luyện thẻ HTML ngữ nghĩa.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Ôn HTML ngữ nghĩa/ })).toHaveCount(0);
});

test("lọc trống, JD thủ công thiếu dữ liệu và hiển thị trên điện thoại", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/jobs");
  await page.getByLabel("Tìm kiếm").fill("không có kết quả");
  await page.getByRole("button", { name: "Tìm kiếm" }).click();
  await expect(page.getByText("Không có tin phù hợp")).toBeVisible();
  await page.getByRole("link", { name: "Nhập JD", exact: true }).click();
  await page.getByLabel("Tên vị trí").fill("Thực tập kiểm thử");
  await page.getByLabel("Doanh nghiệp").fill("Ví dụ");
  await page.getByRole("button", { name: "Xác nhận yêu cầu và xem mức độ phù hợp" }).click();
  await expect(page.getByRole("heading", { name: "Chưa đủ thông tin để đánh giá" })).toBeVisible();
  expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("link", { name: "Xem hành trình" }).click();
  await page.getByRole("link", { name: "Nhật ký tiến bộ" }).click();
  await page.getByRole("link", { name: "Tạo cột mốc", exact: true }).click();
  await page.getByRole("link", { name: "Hủy", exact: true }).click();
  await expect(page).toHaveURL(/\/journey$/);
});

test("hạn cột mốc được lưu, lọc quá hạn và hoàn thành", async ({ page }) => {
  await page.goto("/milestones/new");
  await page.getByLabel("Tên cột mốc").fill("Luyện phỏng vấn có thời hạn");
  await page.getByLabel("Hạn hoàn thành").fill("2020-01-02");
  await page.getByRole("button", { name: "Lưu cột mốc", exact: true }).click();
  const milestone = page.getByRole("link", { name: /Luyện phỏng vấn có thời hạn/ });
  await expect(milestone).toContainText("Quá hạn");
  await expect(milestone).toContainText("02/01/2020");
  await page.getByRole("navigation", { name: "Lọc cột mốc" }).getByRole("link", { name: /Quá hạn/ }).click();
  await expect(milestone).toBeVisible();
  await milestone.click();
  await expect(page.getByLabel("Hạn hoàn thành")).toHaveValue("2020-01-02");
  await page.getByLabel("Điều đã học").fill("Đã luyện trình bày dự án trong 2 phút.");
  await page.getByRole("button", { name: "Hoàn thành và lưu ghi nhận" }).click();
  await expect(milestone).toContainText("Hoàn thành");
  await page.getByRole("navigation", { name: "Lọc cột mốc" }).getByRole("link", { name: /Quá hạn/ }).click();
  await expect(page.getByText("Không có cột mốc trong nhóm này")).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(360);
});

test("tải lại CV gốc và không trả về bản ghi không tồn tại", async ({ page }) => {
  await page.goto("/profile");
  await upload(page, "CV tiếng Việt.pdf");
  await page.getByRole("button", { name: "Lưu hồ sơ", exact: true }).click();
  await expect(page).toHaveURL(/\/journey$/);
  await page.goto("/profile");
  const link = page.getByRole("link", { name: "Tải CV: CV tiếng Việt.pdf", exact: true });
  await expect(link).toBeVisible();
  const response = await page.request.get((await link.getAttribute("href"))!);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(response.headers()["content-disposition"]).toContain(encodeURIComponent("CV tiếng Việt.pdf"));
  expect(await response.body()).toEqual(cv("unused.pdf").buffer);
  const download = page.waitForEvent("download");
  await link.click();
  expect((await download).suggestedFilename()).toBe("CV tiếng Việt.pdf");
  expect((await page.request.get("/api/cv/nonexistent")).status()).toBe(404);
});
