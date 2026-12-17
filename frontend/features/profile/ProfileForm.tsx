"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import type { Profile } from "@/backend/profile/ProfileData";
import { saveProfile } from "@/backend/profile/ProfileActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { days, dayLabel, Slot } from "@/shared/matching/JobMatchingRules";
import type { ActionState } from "@/shared/FormValidation";
import { maxCvSizeBytes } from "@/shared/profile/CvUploadRules";
import { CvImport } from "./CvImport";

export function ProfileForm({ profile, origin, onboarding, updatingCv }: { profile: Profile | null; origin: string; onboarding: boolean; updatingCv: boolean }) {
  const [reviewing, setReviewing] = useState(false);
  const [fields, setFields] = useState({
    major: profile?.major ?? "",
    skills: profile?.skills.join(", ") ?? "",
    months: profile?.months !== null && profile?.months !== undefined ? String(profile.months) : "",
    experience: profile?.experience ?? "",
    projects: profile?.projects ?? "",
  });
  const { skills } = fields;
  const edit = (name: keyof typeof fields, value: string) => setFields((current) => ({ ...current, [name]: value }));
  const [slots, setSlots] = useState<(Slot & { key: number })[]>(() =>
    (profile?.availability ?? []).map((slot, key) => ({ ...slot, key })),
  );
  const [classSlots, setClassSlots] = useState<(Slot & { key: number })[]>(() =>
    (profile?.classSchedule ?? []).map((slot, index) => ({ ...slot, key: 100 + index })),
  );
  const [nextKey, setNextKey] = useState(200);

  async function submitProfile(previous: ActionState, data: FormData) {
    if (onboarding && !reviewing) return previous;
    const cv = data.get("cv");
    if (cv instanceof File) {
      if (!cv.name && !cv.size) data.delete("cv");
      if (cv.size > maxCvSizeBytes) {
        return { error: "CV vượt quá 5 MB. Bạn có thể chọn tệp nhỏ hơn hoặc bỏ tệp để lưu thủ công." };
      }
    }
    return saveProfile(origin, onboarding, updatingCv, previous, data);
  }

  return (
    <ActionForm action={submitProfile}>
      {(pending) => (
        <>
          <div id="profile-cv" hidden={onboarding && reviewing}>
            <CvImport
              title={onboarding ? "Tải CV của bạn" : undefined}
              onApply={(draft) => {
                const additions = Object.fromEntries(
                  Object.entries(draft).filter(
                    ([key, value]) => value && !fields[key as keyof typeof fields].trim(),
                  ),
                );
                setFields({ ...fields, ...additions });
                return Object.keys(additions).length;
              }}
            />
            {onboarding && (
              <button className="button primary" type="button" onClick={() => setReviewing(true)}>
                Xác nhận hồ sơ
              </button>
            )}
          </div>
          <div hidden={onboarding && !reviewing}>
            <div className="stack">
              <section className="card stack">
                <SectionTitle detail="Điền những thông tin bạn muốn dùng để đối chiếu. Các tên kỹ năng đồng nghĩa (như ReactJS/React) sẽ được chuẩn hóa tự động.">
                  Thông tin cơ bản
                </SectionTitle>
                <div className="two">
                  <Field label="Chuyên ngành">
                    <input
                      name="major"
                      value={fields.major}
                      onChange={(event) => edit("major", event.target.value)}
                      placeholder="Ví dụ: Công nghệ thông tin"
                    />
                  </Field>
                  <Field label="Khóa / Năm học">
                    <input name="year" defaultValue={profile?.year} placeholder="Ví dụ: Năm 3" />
                  </Field>
                </div>
                <Field label="Kỹ năng" help="Phân cách bằng dấu phẩy.">
                  <input
                    name="skills"
                    value={skills}
                    onChange={(event) => edit("skills", event.target.value)}
                    placeholder="Ví dụ: HTML, React, Git"
                  />
                </Field>
                <div className="tags">
                  {[...new Set(skills.split(",").map((value) => value.trim()).filter(Boolean))].map((skill) => (
                    <span className="tag" key={skill}>
                      {skill}
                    </span>
                  ))}
                </div>
                <Field label="Kinh nghiệm">
                  <textarea
                    name="experience"
                    rows={3}
                    value={fields.experience}
                    onChange={(event) => edit("experience", event.target.value)}
                    placeholder="Công việc, hoạt động hoặc kinh nghiệm liên quan"
                  />
                </Field>
                <Field
                  label="Số tháng kinh nghiệm"
                  help="Nhập 0 nếu bạn chưa có kinh nghiệm. Có thể để trống nếu chưa xác định."
                >
                  <input
                    type="number"
                    min="0"
                    max="600"
                    name="months"
                    value={fields.months}
                    onChange={(event) => edit("months", event.target.value)}
                  />
                </Field>
                <Field label="Dự án cá nhân">
                  <textarea
                    name="projects"
                    rows={3}
                    value={fields.projects}
                    onChange={(event) => edit("projects", event.target.value)}
                    placeholder="Ví dụ: Xây dựng website cho câu lạc bộ"
                  />
                </Field>
              </section>

              <section className="card stack">
                <SectionTitle detail="Khai báo lịch học cố định trên trường để hệ thống cảnh báo riêng nếu ca làm của JD bị trùng lịch học.">
                  Lịch học cố định (tùy chọn)
                </SectionTitle>
                {classSlots.map((slot, index) => (
                  <div className="slot" key={slot.key}>
                    <Field label={`Buổi học ${index + 1}`}>
                      <select name="classDay" defaultValue={slot.day}>
                        {days.map((day) => (
                          <option key={day} value={day}>
                            {dayLabel(day)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Từ">
                      <input name="classStart" type="time" defaultValue={slot.start} required />
                    </Field>
                    <Field label="Đến">
                      <input name="classEnd" type="time" defaultValue={slot.end} required />
                    </Field>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Xóa buổi học ${index + 1}`}
                      onClick={() => setClassSlots(classSlots.filter((item) => item.key !== slot.key))}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
                <button
                  className="button secondary fit"
                  type="button"
                  disabled={classSlots.length >= 28}
                  onClick={() => {
                    setClassSlots([...classSlots, { key: nextKey, day: 2, start: "07:00", end: "09:00" }]);
                    setNextKey(nextKey + 1);
                  }}
                >
                  <Plus size={16} /> Thêm lịch học cố định
                </button>
              </section>

              <section className="card stack">
                <SectionTitle detail="Thêm các khoảng thời gian bạn có thể làm việc trong tuần.">Lịch rảnh</SectionTitle>
                <Field
                  label="Số buổi có thể làm mỗi tuần"
                  help="Từ 0 đến 7. Điền khi bạn biết số buổi có thể cam kết, kể cả khi ca làm còn linh hoạt."
                >
                  <input
                    name="weeklySessions"
                    type="number"
                    min="0"
                    max="7"
                    defaultValue={profile?.weeklySessions ?? ""}
                  />
                </Field>
                {slots.map((slot, index) => (
                  <div className="slot" key={slot.key}>
                    <Field label={`Ngày ${index + 1}`}>
                      <select name="day" defaultValue={slot.day}>
                        {days.map((day) => (
                          <option key={day} value={day}>
                            {dayLabel(day)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Từ">
                      <input name="start" type="time" defaultValue={slot.start} required />
                    </Field>
                    <Field label="Đến">
                      <input name="end" type="time" defaultValue={slot.end} required />
                    </Field>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Xóa khoảng giờ ${index + 1}`}
                      onClick={() => setSlots(slots.filter((item) => item.key !== slot.key))}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
                <button
                  className="button secondary fit"
                  type="button"
                  disabled={slots.length >= 28}
                  onClick={() => {
                    setSlots([...slots, { key: nextKey, day: 2, start: "09:00", end: "12:00" }]);
                    setNextKey(nextKey + 1);
                  }}
                >
                  <Plus size={16} /> Thêm khoảng giờ
                </button>
              </section>

              <div className="actions">
                <button className="button primary" disabled={pending}>
                  {pending ? "Đang lưu…" : onboarding ? "Lưu điểm xuất phát" : "Lưu hồ sơ"}
                </button>
                {onboarding ? (
                  <button className="button secondary" type="button" onClick={() => setReviewing(false)}>Quay lại bước CV</button>
                ) : (
                  <Link className="button secondary" href={origin ? `/jobs/${origin}/match` : updatingCv ? "/" : "/journey"}>
                    Hủy
                  </Link>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </ActionForm>
  );
}
