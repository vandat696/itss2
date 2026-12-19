import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("đăng ký, đăng nhập, đăng xuất và cô lập hoàn toàn dữ liệu giữa 2 tài khoản", async ({ browser }) => {
  const suffix = randomUUID().slice(0, 8);
  const emailA = `user-a-${suffix}@example.com`;
  const emailB = `user-b-${suffix}@example.com`;
  const password = "Password1234";

  // 1. Truy cập chưa đăng nhập bị chuyển về /login và API trả 401
  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  const unauthApi = await guestPage.request.get("/api/profile");
  expect(unauthApi.status()).toBe(401);
  await guestPage.goto("/profile");
  await expect(guestPage).toHaveURL(/\/login\?next=%2Fprofile/);
  await guestContext.close();

  // 2. Tài khoản A đăng ký qua UI, tạo hồ sơ, upload CV và tạo cột mốc riêng
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await pageA.goto("/register");
  await pageA.getByLabel("Họ và tên").fill("Nguyễn Văn A");
  await pageA.getByLabel("Email").fill(emailA);
  await pageA.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await pageA.getByLabel("Xác nhận mật khẩu").fill(password);
  await pageA.getByRole("button", { name: "Đăng ký" }).click();
  await expect(pageA).toHaveURL(/\/profile$/);
  await expect(pageA.locator(".topbar-account")).toContainText("Nguyễn Văn A");

  await pageA.getByLabel("Chuyên ngành").fill("Khoa học máy tính A");
  await pageA.getByLabel("Kỹ năng").fill("TypeScript, React");
  await pageA.locator('input[name="cv"]').setInputFiles({
    name: "cv-user-a.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7\n%%EOF\n"),
  });
  await pageA.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(pageA).toHaveURL(/\/journey$/);

  const profileARes = await pageA.request.get("/api/profile");
  expect(profileARes.status()).toBe(200);
  const profileA = await profileARes.json();
  const cvIdA = profileA.snapshots[0].id as string;

  const milestoneARes = await pageA.request.post("/api/milestones", {
    data: { title: `Cột mốc riêng của A ${suffix}`, type: "SKILL" },
  });
  expect(milestoneARes.status()).toBe(201);
  const milestoneA = await milestoneARes.json();

  await pageA.goto("/jobs/frontend-demo/match");
  await pageA.getByRole("link", { name: "Xem và nhận bài học" }).click();
  await pageA.getByRole("checkbox", { name: /HTML/ }).check();
  await pageA.getByRole("button", { name: "Nhận 1 bài học" }).click();
  const lesson = pageA.locator('[data-kind="milestone"] > a.lesson-stop').filter({ hasText: "HTML" });
  await expect(lesson).toContainText("HTML");
  const lessonUrl = await lesson.getAttribute("href");

  // Đăng xuất khỏi tài khoản A
  await pageA.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(pageA).toHaveURL(/\/login$/);
  expect((await pageA.request.get("/api/profile")).status()).toBe(401);

  // 3. Tài khoản B đăng ký mới -> hồ sơ trống, không thấy dữ liệu của A, chặn IDOR CV/milestone của A
  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await pageB.goto("/register");
  await pageB.getByLabel("Họ và tên").fill("Trần Thị B");
  await pageB.getByLabel("Email").fill(emailB);
  await pageB.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await pageB.getByLabel("Xác nhận mật khẩu").fill(password);
  await pageB.getByRole("button", { name: "Đăng ký" }).click();
  await expect(pageB).toHaveURL(/\/profile$/);
  await expect(pageB.getByLabel("Chuyên ngành")).toHaveValue("");
  await expect(pageB.getByText("cv-user-a.pdf")).toHaveCount(0);

  expect((await pageB.request.get("/api/profile")).status()).toBe(404);
  expect((await pageB.request.get(`/api/cv/${cvIdA}`)).status()).toBe(404);
  expect((await pageB.request.get(`/api/milestones/${milestoneA.id}`)).status()).toBe(404);
  await pageB.goto("/journeys");
  await expect(pageB.getByText(/nền tảng HTML/)).toHaveCount(0);
  expect(lessonUrl).toMatch(/^\/milestones\//);
  expect((await pageB.request.get(`/api${lessonUrl}`)).status()).toBe(404);
  await pageB.goto(lessonUrl!);
  await expect(pageB).toHaveURL(/\/journey$/);
  await expect(pageB.getByText(/nền tảng HTML/)).toHaveCount(0);

  // Tin mẫu chung vẫn hiển thị cho B
  await pageB.goto("/jobs");
  await expect(pageB.getByRole("link", { name: /Thực tập sinh Frontend/ })).toBeVisible();

  // 4. Đăng nhập lại tài khoản A -> toàn bộ hồ sơ và CV của A vẫn nguyên vẹn
  await pageA.goto("/login");
  await pageA.getByLabel("Email").fill(emailA);
  await pageA.getByLabel("Mật khẩu").fill(password);
  await pageA.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(pageA).toHaveURL(/\/journey$/);
  expect(await (await pageA.request.get(`/api/milestones/${milestoneA.id}`)).json()).toMatchObject({ title: `Cột mốc riêng của A ${suffix}` });
  expect((await pageA.request.get(`/api/cv/${cvIdA}`)).status()).toBe(200);

  await contextA.close();
  await contextB.close();
});
