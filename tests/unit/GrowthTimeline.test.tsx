// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { GrowthTimeline } from "@/frontend/features/journey/GrowthTimeline";
import { renderLocalized as render } from "./renderLocalized";

describe("giao diện Growth Timeline (Task 22)", () => {
  it("hiển thị trạng thái rỗng rõ ràng khi chưa có bản ghi thành quả", () => {
    render(<GrowthTimeline records={[]} />);
    expect(screen.getByText("Chưa có bản ghi thành quả nào")).toBeTruthy();
  });

  it("hiển thị đầy đủ ngày thực hiện, vị trí mục tiêu, tiêu chí, kiến thức, kỹ năng và link minh chứng", () => {
    render(
      <GrowthTimeline
        records={[
          {
            id: "g1",
            title: "Hoàn thành mini-project React",
            knowledge: "Hiểu rõ props, state và xử lý form.",
            skillsGained: ["React", "TypeScript"],
            experienceGained: "Triển khai giao diện tương thích di động.",
            evidenceUrl: "https://github.com/student/react-mini",
            achievedOn: "2026-12-10",
            job: { id: "frontend-demo", title: "Thực tập sinh Frontend", company: "Studio Mây" },
            milestone: {
              id: "m1",
              title: "Làm mini-project áp dụng React",
              successCriteria: "Đẩy mã nguồn lên GitHub kèm README",
            },
          },
        ]}
      />,
    );

    expect(screen.getByText(/10\/12\/2026/)).toBeTruthy();
    expect(screen.getByText(/Thực tập sinh Frontend · Studio Mây/)).toBeTruthy();
    expect(screen.getByText(/Đẩy mã nguồn lên GitHub kèm README/)).toBeTruthy();
    expect(screen.getByText("React")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Minh chứng thực tế/ }).getAttribute("href")).toBe(
      "https://github.com/student/react-mini",
    );
  });
});
