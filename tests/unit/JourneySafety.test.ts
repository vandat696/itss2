import { describe, expect, it, vi } from "vitest";

vi.mock("@/backend/database/PrismaClient", () => ({ db: {} }));

import { safeSkills, safeSlots } from "@/backend/profile/ProfileData";

describe("safeSkills và safeSlots xử lý JSON an toàn", () => {
  it("safeSkills giữ lại chuỗi hợp lệ và bỏ qua dữ liệu lỗi hoặc null", () => {
    expect(safeSkills(["React", "TypeScript"])).toEqual(["React", "TypeScript"]);
    expect(safeSkills(["Git", { name: "SQL", level: "Khá" }, null])).toEqual(["Git", "SQL"]);
    expect(safeSkills(["React", 123, null, undefined, { name: "SQL" }, true, "Git"])).toEqual([
      "React",
      "Git",
    ]);
    expect(safeSkills(null)).toEqual([]);
    expect(safeSkills(undefined)).toEqual([]);
    expect(safeSkills("React")).toEqual([]);
    expect(safeSkills({ skill: "React" })).toEqual([]);
    expect(safeSkills(42)).toEqual([]);
  });

  it("safeSlots lọc các khung giờ hợp lệ và bỏ qua phần tử sai định dạng", () => {
    const validSlot = { day: 2, start: "08:00", end: "11:30" };
    const validSlot2 = { day: 5, start: "13:00", end: "17:00" };
    const input = [
      validSlot,
      null,
      "invalid",
      { day: 1, start: "08:00", end: "11:00" },
      { day: 99, start: "08:00", end: "11:00" },
      { day: 3, start: "15:00", end: "10:00" },
      { day: 4, start: "bad", end: "12:00" },
      validSlot2,
    ];
    expect(safeSlots(input)).toEqual([validSlot, validSlot2]);
    expect(safeSlots(null)).toEqual([]);
    expect(safeSlots(undefined)).toEqual([]);
    expect(safeSlots({})).toEqual([]);
  });

  it("safeSlots giới hạn tối đa 28 khung giờ hợp lệ", () => {
    const many = Array.from({ length: 40 }, () => ({ day: 2, start: "08:00", end: "09:00" }));
    expect(safeSlots(many)).toHaveLength(28);
  });
});
