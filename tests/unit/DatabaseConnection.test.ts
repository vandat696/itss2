import { describe, expect, it, vi } from "vitest";
import {
  isTransientDatabaseError,
  normalizeDatabaseUrl,
  withDatabaseRetry,
} from "@/backend/database/DatabaseConnection";

describe("DatabaseConnection", () => {
  it("tự động thêm pgbouncer=true và timeout cho Neon pooler URL", () => {
    const raw =
      "postgresql://user:pass@ep-empty-violet-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
    const normalized = normalizeDatabaseUrl(raw);
    const parsed = new URL(normalized!);

    expect(parsed.searchParams.get("sslmode")).toBe("require");
    expect(parsed.searchParams.get("channel_binding")).toBe("require");
    expect(parsed.searchParams.get("pgbouncer")).toBe("true");
    expect(parsed.searchParams.get("connect_timeout")).toBe("15");
    expect(parsed.searchParams.get("pool_timeout")).toBe("20");
  });

  it("không thêm pgbouncer=true cho kết nối PostgreSQL trực tiếp và giữ nguyên tham số sẵn có", () => {
    const raw = "postgresql://user:pass@127.0.0.1:5432/michii?connect_timeout=30&pool_timeout=25";
    const normalized = normalizeDatabaseUrl(raw);
    const parsed = new URL(normalized!);

    expect(parsed.searchParams.get("pgbouncer")).toBeNull();
    expect(parsed.searchParams.get("connect_timeout")).toBe("30");
    expect(parsed.searchParams.get("pool_timeout")).toBe("25");
  });

  it("nhận diện lỗi kết nối/transaction tạm thời và thử lại một lần", async () => {
    expect(isTransientDatabaseError({ code: "P2028", message: "Transaction already closed" })).toBe(true);
    expect(isTransientDatabaseError({ code: "P1017", message: "Server has closed the connection" })).toBe(true);
    expect(isTransientDatabaseError(new Error('prepared statement "s0" already exists'))).toBe(true);
    expect(isTransientDatabaseError({ code: "P2002", message: "Unique constraint failed" })).toBe(false);

    const op = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce({ code: "P2028", message: "Unable to start a transaction in the given time" })
      .mockResolvedValueOnce("ok");

    await expect(withDatabaseRetry(op, { retries: 1, delayMs: 1 })).resolves.toBe("ok");
    expect(op).toHaveBeenCalledTimes(2);
  });

  it("không thử lại với lỗi nghiệp vụ không phải lỗi kết nối tạm thời", async () => {
    const op = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("Validation failed"));

    await expect(withDatabaseRetry(op, { retries: 2, delayMs: 1 })).rejects.toThrow("Validation failed");
    expect(op).toHaveBeenCalledTimes(1);
  });
});
