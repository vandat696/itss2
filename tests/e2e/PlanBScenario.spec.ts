import { expect, test } from "@playwright/test";

test("kịch bản chung Phương án B xuyên suốt Luồng 1 và Luồng 2", async ({ page, request }) => {
  const reset = await request.post("/api/plan-b/reset");
  expect(reset.ok()).toBe(true);

  // T1: Tạo hồ sơ nhập tay có lịch học, giờ rảnh, số buổi và kiểm tra mốc xuất phát bất biến
  await page.goto("/profile");
  await page.getByLabel("Chuyên ngành *").fill("Công nghệ thông tin");
  await page.getByLabel("Khóa / Năm học").fill("Năm 3");
  await page.getByLabel("Kỹ năng").fill("HTML5, Git");
  await page.getByLabel("Số tháng kinh nghiệm").fill("0");
  await page.getByLabel("Số buổi có thể làm việc / tuần (0–7)").fill("3");
  await page.getByRole("button", { name: "Thêm lịch học" }).click();
  await page.getByRole("button", { name: "Thêm khoảng giờ" }).click();
  await page.getByRole("button", { name: "Xem lại & xác nhận hồ sơ" }).click();
  await expect(page.getByText("Xác nhận hồ sơ trước khi lưu")).toBeVisible();
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(page).toHaveURL(/\/journey/);

  // Kiểm tra giữ ID và mốc xuất phát sau khi reload
  await page.goto("/profile");
  await page.reload();
  await expect(page.getByText("student-plan-b")).toBeVisible();
  await expect(page.getByText("Mốc xuất phát ban đầu (bất biến)")).toBeVisible();

  // T2: Gợi ý 5 JD mẫu theo độ phù hợp -> mở xác nhận điều kiện song song
  await page.goto("/jobs");
  await expect(page.getByText("Xếp theo mức độ phù hợp tham khảo")).toBeVisible();
  await page.getByRole("link", { name: /Thực tập sinh Frontend/ }).click();
  await page.getByRole("button", { name: "Xác nhận yêu cầu và xem mức độ phù hợp" }).click();
  await expect(page).toHaveURL(/\/jobs\/frontend-demo\/match/);

  // T3: Kiểm tra thẻ kết quả, lưu ý không phải xác suất trúng tuyển, lịch sử & so sánh
  await expect(page.getByText("không phải xác suất trúng tuyển")).toBeVisible();
  await expect(page.getByText("Mới có 1 bản lưu đối chiếu")).toBeVisible();
  await page
    .getByLabel("Ghi nhận thông tin mới từ doanh nghiệp hoặc cập nhật hồ sơ để đối chiếu lại")
    .fill("Doanh nghiệp xác nhận linh hoạt tuần thi");
  await page.getByRole("button", { name: "Lưu bản đối chiếu mới theo ngày" }).click();
  await expect(page.getByText("So sánh thay đổi giữa hai lần đối chiếu")).toBeVisible();

  // T4: Gợi ý mục tiêu từ kỹ năng thiếu -> chọn & lưu ở trạng thái Đang mở
  await page.getByRole("link", { name: "Chọn mục tiêu gợi ý từ kỹ năng thiếu" }).click();
  await expect(page).toHaveURL(/\/jobs\/frontend-demo\/goals/);
  await page.getByRole("button", { name: /Lưu \d+ mục tiêu đã chọn/ }).click();
  await expect(page).toHaveURL(/\/journey\?goalsSaved=/);

  // T5: Ghi nhận thành quả có URL minh chứng -> kiểm tra Timeline & Tiến bộ cá nhân
  await page.getByLabel("Tiêu đề thành quả *").fill("Hoàn thành bài tập React cơ bản");
  await page.getByLabel("Kiến thức đã học *").fill("Hiểu state, props và tách component.");
  await page.getByLabel("Kỹ năng đạt được").fill("ReactJS");
  await page.getByLabel("URL minh chứng (GitHub, Demo, Bài viết…)").fill("https://github.com/example/react-mini");
  await page.getByRole("button", { name: "Lưu thành quả vào Timeline" }).click();
  await expect(page.getByText("Hoàn thành bài tập React cơ bản")).toBeVisible();
  await expect(page.getByText("+ React")).toBeVisible();
  await expect(page.getByText("không đánh đồng số lượng mục tiêu hoàn thành với năng lực tuyển dụng")).toBeVisible();
});
