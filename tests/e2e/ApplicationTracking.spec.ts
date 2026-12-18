import { expect, test } from "@playwright/test";

test("Trang theo dõi ứng tuyển đã được gỡ", async ({ request }) => {
  for (const path of ["/applications", "/applications/new", "/applications/example"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
});
