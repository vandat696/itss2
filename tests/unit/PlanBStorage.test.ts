import { describe, expect, it } from "vitest";
import {
  clearPlanBBrowserStorage,
  planBKey,
  readPlanBStorage,
  removePlanBStorage,
  writePlanBStorage,
  type StorageAdapter,
} from "@/frontend/lib/PlanBBrowserStorage";
import { PLAN_B_PROFILE_ID, PLAN_B_STORAGE_PREFIX, PLAN_VARIANT } from "@/shared/planb/PlanBTypes";

function createMemoryStorage(): StorageAdapter {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => { store.set(key, value); },
    removeItem: (key) => { store.delete(key); },
    get length() { return store.size; },
    key: (index) => [...store.keys()][index] ?? null,
  };
}

describe("nền tảng lưu trữ tách biệt Phương án B", () => {
  it("dùng tiền tố khóa riêng và không ghi đè dữ liệu Phương án A", () => {
    const storage = createMemoryStorage();
    storage.setItem("profile_draft", JSON.stringify({ id: "student", major: "Plan A" }));
    storage.setItem("michii_plan_a:profile", JSON.stringify({ id: "student", major: "Plan A" }));

    expect(PLAN_VARIANT).toBe("B");
    expect(PLAN_B_PROFILE_ID).toBe("student-plan-b");
    expect(planBKey("profile_draft")).toBe(`${PLAN_B_STORAGE_PREFIX}profile_draft`);

    writePlanBStorage("profile_draft", { id: PLAN_B_PROFILE_ID, major: "CNTT - Plan B" }, storage);

    expect(JSON.parse(storage.getItem("profile_draft")!)).toEqual({ id: "student", major: "Plan A" });
    expect(readPlanBStorage("profile_draft", null, storage)).toEqual({
      id: "student-plan-b",
      major: "CNTT - Plan B",
    });
  });

  it("giữ nguyên ID và dữ liệu qua các lần đọc lại và chỉ xóa khóa của Phương án B khi reset", () => {
    const storage = createMemoryStorage();
    storage.setItem("plan_a_key", "keep-me");
    writePlanBStorage("session", { profileId: "student-plan-b", lastJobId: "frontend-demo" }, storage);
    writePlanBStorage("draft", { title: "Mục tiêu thử" }, storage);

    // Simulate reload by reading back through the same adapter
    expect(readPlanBStorage("session", { profileId: "", lastJobId: "" }, storage)).toEqual({
      profileId: "student-plan-b",
      lastJobId: "frontend-demo",
    });

    removePlanBStorage("draft", storage);
    expect(readPlanBStorage("draft", null, storage)).toBeNull();

    const deletedCount = clearPlanBBrowserStorage(storage);
    expect(deletedCount).toBe(1);
    expect(readPlanBStorage("session", null, storage)).toBeNull();
    expect(storage.getItem("plan_a_key")).toBe("keep-me");
  });
});
