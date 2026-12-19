import { expect, test } from "@playwright/test";
import { signUpTestUser } from "./AuthHelper";

test.beforeEach(async ({ page }) => {
  await signUpTestUser(page);
});

function textCv() {
  const stream = "BT /F1 12 Tf 72 740 Td (Major: Computer Science) Tj 0 -22 Td (Technical Skills: Python, Docker) Tj 0 -22 Td (Experience: Built a student portal) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = Buffer.byteLength(pdf);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Root 1 0 R /Size ${objects.length + 1} >>\nstartxref\n${xref}\n%%EOF\n`;
  return { name: "test-profile.pdf", mimeType: "application/pdf", buffer: Buffer.from(pdf) };
}

test("xem trước CV, giữ dữ liệu nhập tay và giữ nguyên bản chụp ban đầu", async ({ page }) => {
  const request = page.request;
  const baselineBefore = await request.get("/api/profile/baseline");
  expect([200, 404]).toContain(baselineBefore.status());
  const initial = baselineBefore.ok() ? await baselineBefore.json() : undefined;

  await page.goto("/profile");
  await page.getByLabel("Chuyên ngành").fill("Chuyên ngành nhập tay");
  await page.locator('input[name="skills"]').fill("");
  await page.locator('input[name="cv"]').setInputFiles(textCv());
  await expect(page.getByText("Python, Docker", { exact: true })).toBeVisible();
  await expect(page.locator('input[name="skills"]')).toHaveValue("Python, Docker");
  await expect(page.getByLabel("Chuyên ngành")).toHaveValue("Chuyên ngành nhập tay");
  await page.getByLabel("Số buổi có thể làm mỗi tuần").fill("3");
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(page).toHaveURL(/\/journey$/);

  const saved = await request.get("/api/profile");
  expect(await saved.json()).toMatchObject({ major: "Chuyên ngành nhập tay", skills: ["Python", "Docker"], weeklySessions: 3 });
  const beforeUpdate = await request.get("/api/profile/baseline");
  const baseline = await beforeUpdate.json();
  if (initial) expect(baseline).toEqual(initial);
  else expect(baseline.profile).toMatchObject({ major: "Chuyên ngành nhập tay", weeklySessions: 3 });

  const update = await request.put("/api/profile", { data: {
    major: "Công nghệ thông tin", year: "", skills: ["Python", "React"], months: 2, experience: "Dự án thử nghiệm",
    projects: "", weeklySessions: 3, availability: [{ day: 2, start: "09:00", end: "12:00" }],
  } });
  await expect(update).toBeOK();
  const unchanged = await request.get("/api/profile/baseline");
  expect(await unchanged.json()).toEqual(baseline);
  const duplicate = await request.post("/api/profile", { data: await update.json() });
  expect(duplicate.status()).toBe(409);
});

test("lọc lịch rảnh, kiểm tra số buổi và tạo nhiệm vụ khi lịch chưa rõ", async ({ page }) => {
  const request = page.request;
  const profile = {
    major: "Công nghệ thông tin", year: "", skills: ["HTML", "React"], experience: "",
    months: 0, projects: "", weeklySessions: 3, availability: [{ day: 2, start: "09:00", end: "12:00" }],
  };
  const created = await request.post("/api/profile", { data: profile });
  await expect(created.status() === 409 ? await request.put("/api/profile", { data: profile }) : created).toBeOK();

  await page.goto("/jobs?available=1");
  await expect(page.getByRole("link", { name: /Thực tập sinh Frontend/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Cộng tác viên hỗ trợ IT/ })).toHaveCount(0);

  const extracted = await request.post("/api/jobs/extract", { data: { text: "Yêu cầu bắt buộc:\n- Tối thiểu 3 buổi/tuần\n- Thứ 2 09:00-12:00" } });
  await expect(extracted).toBeOK();
  expect((await extracted.json()).suggestions).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "SESSIONS", value: "3", type: "REQUIRED" })]));

  await page.goto("/jobs?job=new");
  await page.getByLabel("Tên vị trí").fill("Đối chiếu lịch Phase 2");
  await page.getByLabel("Doanh nghiệp").fill("Kiểm thử Team A");
  await page.getByRole("button", { name: "Thêm tiêu chí" }).click();
  await page.getByLabel("Mức độ", { exact: true }).selectOption("REQUIRED");
  await page.getByLabel("Đối chiếu", { exact: true }).selectOption("SESSIONS");
  await page.getByLabel("Nội dung yêu cầu").fill("3");
  await page.getByRole("button", { name: "Xác nhận yêu cầu và xem mức độ phù hợp" }).click();
  await expect(page.getByText("100%", { exact: true })).toBeVisible();
  const jobId = new URL(page.url()).pathname.split("/")[2];

  await expect(await request.put("/api/profile", { data: { ...profile, weeklySessions: 2 } })).toBeOK();
  await page.goto(`/jobs/${jobId}/match`);
  await expect(page.getByText("0%", { exact: true })).toBeVisible();
  await expect(page.locator("#match-history")).toHaveCount(0);
  await expect(await request.put("/api/profile", { data: { ...profile, weeklySessions: null } })).toBeOK();
  await page.goto(`/jobs/${jobId}/match`);
  await expect(page.getByText("Chưa đủ thông tin để đánh giá")).toBeVisible();
  await page.getByRole("link", { name: "Tạo nhiệm vụ" }).click();
  await page.getByRole("button", { name: "Nhận nhiệm vụ" }).click();
  await expect(page.locator("#learning-latest")).toContainText("3 buổi mỗi tuần");
  const result = await request.get(`/api/jobs/${jobId}/assessments`);
  await expect(result).toBeOK();
  expect(await result.json()).toMatchObject({
    jobId, count: 3, latest: { percent: null }, assessments: [{ percent: null }, { percent: 0 }, { percent: 100 }],
  });
});

test("lưu nháp, hoàn thành, sửa thành quả và giữ nhật ký sau khi xóa cột mốc", async ({ page }) => {
  const request = page.request;
  await page.goto("/milestones/new");
  await page.getByLabel("Mẫu cột mốc").selectOption("PROJECT");
  await page.getByRole("button", { name: "Áp dụng mẫu" }).click();
  await expect(page.getByLabel("Tiêu chí hoàn thành")).toHaveValue(/bản chạy thử/);
  await page.getByLabel("Tên cột mốc").fill("Cột mốc Phase 2");
  await page.getByLabel("Nghề nghiệp hướng tới").fill("Frontend");
  await page.getByLabel("Kỹ năng đã luyện").fill("TypeScript");
  await page.getByRole("button", { name: "Lưu cột mốc", exact: true }).click();
  await expect(page).toHaveURL(/\/milestones$/);
  const milestones = await (await request.get("/api/milestones")).json();
  const draft = milestones.find((item: { title: string }) => item.title === "Cột mốc Phase 2");
  await page.goto(`/milestones/${draft.id}`);
  await expect(page.getByLabel("Kỹ năng đã luyện")).toHaveValue("TypeScript");
  const milestoneId = new URL(page.url()).pathname.split("/")[2];
  const path = `/api/milestones/${milestoneId}`;
  expect((await request.put(`${path}/result`, { data: { learned: "Chưa hoàn thành" } })).status()).toBe(409);
  await page.getByLabel("Điều đã học").fill("Làm quen với kiểu dữ liệu.");
  await page.getByRole("button", { name: "Hoàn thành và lưu ghi nhận" }).click();
  await expect(page).toHaveURL(/\/milestones$/);
  await page.goto("/journey");
  const skills = page.locator(".stats-totals > div").filter({ hasText: "Kỹ năng đã luyện" }).locator("dd");
  await expect(skills).toHaveText("1");
  const before = await (await request.get(`${path}/result`)).json();
  expect(before.detail).toBe("Làm quen với kiểu dữ liệu.");

  const edited = await request.put(`${path}/result`, { data: { learned: "Đã áp dụng kiểu dữ liệu.", skills: ["TypeScript"], projects: "Đã chạy thử" } });
  await expect(edited).toBeOK();
  expect(await edited.json()).toMatchObject({ id: before.id, milestoneId, detail: "Đã áp dụng kiểu dữ liệu." });
  await page.reload();
  await expect(skills).toHaveText("1");
  expect((await request.delete(path)).status()).toBe(204);
  await page.reload();
  await expect(skills).toHaveText("1");
  await expect(page.getByRole("link", { name: /Cột mốc Phase 2/ })).toHaveCount(0);
});

test("giao diện không tràn ngang khi dùng bàn phím và giảm chuyển động", async ({ page }) => {
  await page.goto("/jobs?job=frontend-demo");
  await expect(page.getByLabel("Tên vị trí")).toHaveCount(0);
  await page.getByRole("button", { name: "Đối chiếu JD với hồ sơ" }).click();
  await expect(page).toHaveURL(/\/profile\?job=frontend-demo$/);
  await page.getByLabel("Kỹ năng").fill("HTML");
  await page.getByRole("button", { name: "Lưu hồ sơ", exact: true }).click();
  await expect(page).toHaveURL(/\/match$/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    for (const route of ["/journey", "/jobs?available=1", "/profile", "/milestones/new", "/jobs/frontend-demo/match"]) {
      await page.goto(route);
      await expect(page.locator("main h1")).toBeVisible();
      expect(await page.locator("body").evaluate((body) => body.scrollWidth), `${route} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Đến nội dung chính" })).toBeFocused();
});
