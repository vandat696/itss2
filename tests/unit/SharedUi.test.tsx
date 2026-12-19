// @vitest-environment jsdom

import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Empty, Heading } from "@/frontend/components/SharedUi";
import { renderLocalized as render } from "./renderLocalized";

afterEach(cleanup);
it("chỉ hiển thị tiêu đề và phần giới thiệu tiếng Việt", () => {
  const { container } = render(<Heading title="Hồ sơ năng lực">Thông tin của bạn</Heading>);
  expect(screen.getByRole("heading", { name: "Hồ sơ năng lực" })).toBeTruthy();
  expect(screen.getByText("Thông tin của bạn")).toBeTruthy();
  expect(container.querySelector('[lang="ja"]')).toBeNull();
});
it("hiển thị hướng dẫn trong trạng thái trống", () => {
  render(<Empty title="Không có tin phù hợp">Thử đổi bộ lọc.</Empty>);
  expect(screen.getByText("Thử đổi bộ lọc.")).toBeTruthy();
});
it.each([["en", "No matching jobs"], ["ja", "条件に合う求人がありません"]] as const)(
  "hiển thị nội dung đã dịch theo ngôn ngữ %s", (locale, title) => {
    render(<Empty title="Không có tin phù hợp">Thử đổi từ khóa hoặc bộ lọc.</Empty>, undefined, locale);
    expect(screen.getByText(title)).toBeTruthy();
  },
);
