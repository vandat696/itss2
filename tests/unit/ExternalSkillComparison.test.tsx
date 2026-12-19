// @vitest-environment jsdom
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ExternalSkillComparison } from "@/frontend/features/matching/ExternalSkillComparison";
import { renderLocalized } from "./renderLocalized";

afterEach(cleanup);

it("compares skills from a posting without pretending they have a requirement weight", () => {
  renderLocalized(<ExternalSkillComparison skills={["React", "Docker"]} profileSkills={["React.js"]} />);
  const comparison = screen.getByRole("region", { name: "Kỹ năng được nhắc đến trong JD" });
  const matching = within(comparison).getByRole("heading", { name: "Đã có trong hồ sơ" });
  expect(matching.parentElement?.textContent).toContain("React");
  const missing = within(comparison).getByRole("heading", { name: "Chưa thấy trong hồ sơ" });
  expect(missing.parentElement?.textContent).toContain("Docker");
  expect(comparison.textContent).toContain("được để ngoài tỷ lệ phù hợp");
});

it("marks skills as undetermined when the profile has no skills", () => {
  renderLocalized(<ExternalSkillComparison skills={["React"]} profileSkills={[]} />);
  expect(screen.getByRole("heading", { name: "Chưa đủ dữ liệu hồ sơ" }).parentElement?.textContent).toContain("React");
  expect(screen.queryByRole("heading", { name: "Chưa thấy trong hồ sơ" })).toBeNull();
});
