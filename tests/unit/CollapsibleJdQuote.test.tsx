// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { CollapsibleJdQuote } from "@/frontend/features/matching/CollapsibleJdQuote";
import { renderLocalized as render } from "./renderLocalized";

describe("trích dẫn JD thu gọn cho màn hình di động", () => {
  it("tự động thu gọn trích dẫn dài và cho phép mở rộng / thu gọn lại", () => {
    const longQuote =
      "Ứng viên cần nắm vững kiến thức HTML, CSS, JavaScript hiện đại, có kinh nghiệm xây dựng giao diện responsive tương thích điện thoại, biết dùng Git workflow và sẵn sàng tham gia review code cùng đội ngũ sản phẩm hàng tuần.";
    render(<CollapsibleJdQuote text={longQuote} />);

    const toggle = screen.getByRole("button", { name: "Xem thêm" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(longQuote)).toBeNull();

    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Thu gọn" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(longQuote)).toBeTruthy();
  });

  it("hiển thị trực tiếp trích dẫn ngắn mà không cần nút Xem thêm", () => {
    render(<CollapsibleJdQuote text="Biết HTML và React" />);
    expect(screen.getByText("Biết HTML và React")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Xem thêm" })).toBeNull();
  });
});
