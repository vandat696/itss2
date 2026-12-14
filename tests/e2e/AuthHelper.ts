import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export async function signUpTestUser(
  page: Page,
  options?: { name?: string; email?: string; password?: string },
) {
  const email = options?.email ?? `student-${randomUUID()}@example.com`;
  const name = options?.name ?? "Sinh viên Kiểm thử";
  const password = options?.password ?? "TestPass1234";

  const response = await page.request.post("/api/auth/register", {
    data: { name, email, password, confirmPassword: password },
  });
  expect(response.status()).toBe(201);
  return { name, email, password };
}
