// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Profile } from "@/backend/profile/ProfileData";
import { ProfileForm } from "@/frontend/features/profile/ProfileForm";
import { blankEntry, packEntries, profileEntries, unpackEntries } from "@/shared/profile/ProfileEntries";
import { renderLocalized } from "./renderLocalized";

vi.mock("@/backend/profile/ProfileActions", () => ({ saveProfile: vi.fn() }));
afterEach(cleanup);

it("allows a student without a CV to rate skills before confirming", () => {
  const view = renderLocalized(<ProfileForm profile={null} origin="" onboarding updatingCv={false} />);
  fireEvent.click(screen.getByRole("button", { name: "Nhập hồ sơ không cần CV" }));
  fireEvent.change(screen.getByLabelText("Thêm từ danh sách"), { target: { value: "Python" } });
  fireEvent.change(screen.getByLabelText("Trình độ Python"), { target: { value: "Khá" } });
  const data = new FormData(view.container.querySelector("form")!);
  expect(data.getAll("ratedName")).toEqual(["Python"]);
  expect(data.getAll("skillLevel")).toEqual(["Khá"]);
});

it("keeps multiple work entries and optional Git links after saving and reopening the form", () => {
  const props = { origin: "", onboarding: false, updatingCv: false };
  const view = renderLocalized(<ProfileForm {...props} profile={null} />);
  const change = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });
  change(screen.getByLabelText("Thêm từ danh sách"), "React");
  change(screen.getByLabelText("Thêm từ danh sách"), "Python");
  fireEvent.click(screen.getByRole("button", { name: "Xóa React" }));
  expect((screen.getByLabelText("Kỹ năng") as HTMLInputElement).value).toBe("Python");
  for (const index of [1, 2]) {
    fireEvent.click(screen.getByText("Thêm kinh nghiệm"));
    const work = within(screen.getByRole("group", { name: `Kinh nghiệm ${index}` }));
    change(work.getByLabelText("Loại kinh nghiệm"), "Thực tập");
    change(work.getByLabelText("Vị trí / Tổ chức"), `Studio ${index}`);
    fireEvent.click(screen.getByText("Thêm dự án"));
    const project = within(screen.getByRole("group", { name: `Dự án ${index}` }));
    change(project.getByLabelText("Chủ đề"), `App ${index}`);
    change(project.getByLabelText("Mô tả"), `Line 1\nLine ${index}`);
    if (index === 2) change(project.getByLabelText("Link Git (tùy chọn)"), "https://github.com/demo/app");
  }
  const form = new FormData(view.container.querySelector("form")!);
  const profile = {
    skills: ["Python"],
    experience: profileEntries.parse(form.get("experience")),
    projects: profileEntries.parse(form.get("projects")),
  } as Profile;
  view.unmount();
  renderLocalized(<ProfileForm {...props} profile={profile} />);
  expect(screen.getByDisplayValue("Studio 1")).toBeTruthy();
  expect(screen.getByDisplayValue("Studio 2")).toBeTruthy();
  expect(screen.getByDisplayValue("App 1")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Xóa Dự án 1" }));
  expect(screen.queryByDisplayValue("App 1")).toBeNull();
  expect(screen.getByDisplayValue("App 2")).toBeTruthy();
  expect(screen.getByDisplayValue("https://github.com/demo/app")).toBeTruthy();
});

it("preserves old CV text and rejects unsupported Git URLs", () => {
  const text = "First project\nSecond project";
  expect(packEntries(unpackEntries(text))).toBe(text);
  expect(packEntries([blankEntry])).toBe("");
  const invalid = packEntries([{ ...blankEntry, title: "App", git: "ftp://example.org/app" }]);
  expect(profileEntries.safeParse(invalid).success).toBe(false);
});
