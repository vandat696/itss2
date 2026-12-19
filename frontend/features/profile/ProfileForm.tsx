"use client";

import { useT } from "@/frontend/i18n/useT";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, X } from "lucide-react";
import type { Profile } from "@/backend/profile/ProfileData";
import { saveProfile } from "@/backend/profile/ProfileActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { TimeSelect } from "@/frontend/components/TimeSelect";
import { days, dayLabel, Slot } from "@/shared/matching/JobMatchingRules";
import type { ActionState } from "@/shared/FormValidation";
import { maxCvSizeBytes } from "@/shared/profile/CvUploadRules";
import { dedupeCanonicalSkills, majorDictionary, skillDictionary } from "@/shared/matching/SkillDictionary";
import { blankEntry, packEntries, unpackEntries } from "@/shared/profile/ProfileEntries";
import { CvImport, type CvApplyDraft } from "./CvImport";
import { ProfileEntryList } from "./ProfileEntryList";
import { proficiency, skillKey } from "@/shared/profile/SkillRatings";
import "./ProfileFields.css";

const majors = [
  ...majorDictionary.map(entry => entry.canonical),
  "Khoa học máy tính", "Kỹ thuật phần mềm", "Hệ thống thông tin", "An toàn thông tin",
  "Trí tuệ nhân tạo", "Kỹ thuật máy tính", "Điện tử viễn thông", "Cơ điện tử",
  "Quản trị kinh doanh", "Tài chính ngân hàng", "Kế toán", "Ngôn ngữ Nhật",
];
const years = ["Năm 1", "Năm 2", "Năm 3", "Năm 4", "Năm 5", "Năm 6", "Đã tốt nghiệp"];
const skillChoices = skillDictionary.map(item => item.canonical).sort();

export function ProfileForm({ profile, origin, onboarding, updatingCv }: { profile: Profile | null; origin: string; onboarding: boolean; updatingCv: boolean }) {
  const t = useT();
  const [reviewing, setReviewing] = useState(false);
  const [manual, setManual] = useState(false);
  const [ratings, setRatings] = useState<Record<string, string>>(() =>
    Object.fromEntries((profile?.skillRatings ?? []).map(item => [skillKey(item.name), item.level])),
  );
  const [fields, setFields] = useState({
    major: profile?.major ?? "",
    year: profile?.year ?? "",
    skills: profile?.skills.join(", ") ?? "",
    months: profile?.months !== null && profile?.months !== undefined ? String(profile.months) : "",
  });
  const [experience, setExperience] = useState(() => unpackEntries(profile?.experience ?? ""));
  const [projects, setProjects] = useState(() => unpackEntries(profile?.projects ?? ""));
  const skills = dedupeCanonicalSkills(fields.skills.split(","));
  const edit = (name: keyof typeof fields, value: string) => setFields((current) => ({ ...current, [name]: value }));
  const [slots, setSlots] = useState<(Slot & { key: number })[]>(() =>
    (profile?.availability ?? []).map((slot, key) => ({ ...slot, key })),
  );
  const [classSlots, setClassSlots] = useState<(Slot & { key: number })[]>(() =>
    (profile?.classSchedule ?? []).map((slot, index) => ({ ...slot, key: 100 + index })),
  );
  const [nextKey, setNextKey] = useState(200);

  const latest = useRef({ fields, experience, projects });
  useEffect(() => {
    latest.current = { fields, experience, projects };
  }, [fields, experience, projects]);
  const [previous, setPrevious] = useState<typeof latest.current | null>(null);

  function applyDraft({ experience: work, projects: portfolio, ...draft }: CvApplyDraft) {
    // Extraction is asynchronous. Keep edits made while the file was being read.
    const current = latest.current;
    const additions = Object.fromEntries(Object.entries(draft).filter(
      ([key, value]) => value?.trim() && !current.fields[key as keyof typeof fields].trim(),
    ));
    let count = Object.keys(additions).length;
    if (count) setFields({ ...current.fields, ...additions });
    if (work && !packEntries(current.experience)) {
      setExperience([{ ...blankEntry, description: work }]);
      count++;
    }
    if (portfolio && !packEntries(current.projects)) {
      setProjects([{ ...blankEntry, description: portfolio }]);
      count++;
    }
    if (count) setPrevious(before => before ?? current);
    return count;
  }

  function undoDraft() {
    if (!previous) return;
    setFields(previous.fields);
    setExperience(previous.experience);
    setProjects(previous.projects);
    setPrevious(null);
  }

  async function submitProfile(previous: ActionState, data: FormData) {
    if (onboarding && !reviewing) return previous;
    const cv = data.get("cv");
    if (manual) data.delete("cv");
    if (!manual && cv instanceof File) {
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
              title={t(onboarding ? "Tải CV của bạn" : undefined)}
              onApply={applyDraft}
              onUndo={undoDraft}
              canUndo={previous !== null}
            />
            {onboarding && (
              <div className="actions">
                <button className="button primary" type="button" onClick={() => { setManual(false); setReviewing(true); }}>{t("Xác nhận hồ sơ")}</button>
                <button className="button secondary" type="button" onClick={() => { setManual(true); setReviewing(true); }}>{t("Nhập hồ sơ không cần CV")}</button>
              </div>
            )}
          </div>
          <div hidden={onboarding && !reviewing}>
            <div className="stack">
              <section className="card stack">
                <SectionTitle>{t("Thông tin cơ bản")}</SectionTitle>
                <div className="two">
                  <Field label={t("Chuyên ngành")}>
                    <input name="major" list="profile-majors" value={fields.major} maxLength={160}
                      onChange={event => edit("major", event.target.value)} placeholder={t("Chọn hoặc nhập chuyên ngành")} />
                  </Field>
                  <datalist id="profile-majors">
                    {majors.map(major => <option key={major} value={major} />)}
                  </datalist>
                  <Field label={t("Khóa / Năm học")}>
                    <input name="year" list="profile-years" value={fields.year} onChange={event => edit("year", event.target.value)} maxLength={160}
                      placeholder={t("Chọn năm hoặc nhập khóa")} />
                  </Field>
                  <datalist id="profile-years">
                    {years.map(year => <option key={year} value={t(year)} />)}
                  </datalist>
                </div>
                <div className="two">
                  <Field label={t("Kỹ năng")}>
                    <input name="skills" value={fields.skills} placeholder={t("Ví dụ: HTML, React, Git")}
                      onChange={event => edit("skills", event.target.value)} />
                  </Field>
                  <Field label={t("Thêm từ danh sách")}>
                    <select value="" onChange={event => edit("skills", [...skills, event.target.value].join(", "))}>
                      <option value="" disabled>{t("Chọn kỹ năng")}</option>
                      {skillChoices.map(skill => (
                        <option key={skill} disabled={skills.includes(skill)} value={skill}>{skill}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                {skills.length > 0 && (
                  <fieldset className="stack compact">
                    <legend>{t("Tự đánh giá kỹ năng")}</legend>
                    {skills.map(skill => {
                      const key = skillKey(skill);
                      return <div key={key} className="skill-rating">
                        <strong>{skill}</strong>
                        <input type="hidden" name="ratedName" value={skill} />
                        <select name="skillLevel" aria-label={t(`Trình độ ${skill}`)}
                          value={Object.hasOwn(ratings, key) ? ratings[key] : ""}
                          onChange={event => setRatings({ ...ratings, [key]: event.target.value })}>
                          <option value="">{t("Chưa đánh giá")}</option>
                          {proficiency.map(level => <option key={level} value={level}>{t(level)}</option>)}
                        </select>
                        <button type="button" className="icon-button" aria-label={t(`Xóa ${skill}`)}
                          onClick={() => edit("skills", skills.filter(value => value !== skill).join(", "))}>
                          <X size={16} aria-hidden="true" />
                        </button>
                      </div>;
                    })}
                  </fieldset>
                )}
                <Field
                  label={t("Số tháng kinh nghiệm")}
                  help={t("Nhập 0 nếu bạn chưa có kinh nghiệm. Có thể để trống nếu chưa xác định.")}
                >
                  <input
                    type="number"
                    min="0"
                    max="600"
                    name="months"
                    list="profile-months"
                    value={fields.months}
                    onChange={(event) => edit("months", event.target.value)}
                  />
                </Field>
                <datalist id="profile-months">
                  {[0, 1, 3, 6, 9, 12, 18, 24, 36, 48, 60].map(value => <option key={value} value={value} />)}
                </datalist>
              </section>
              <ProfileEntryList name="experience" entries={experience} onChange={setExperience} />
              <ProfileEntryList name="projects" entries={projects} onChange={setProjects} />

              <section className="card stack">
                <SectionTitle detail={t("Khai báo lịch học cố định trên trường để hệ thống cảnh báo riêng nếu ca làm của JD bị trùng lịch học.")}>{t("Lịch học cố định (tùy chọn)")}</SectionTitle>
                {classSlots.map((slot, index) => (
                  <div className="slot" key={slot.key}>
                    <Field label={t(`Buổi học ${index + 1}`)}>
                      <select name="classDay" defaultValue={slot.day}>
                        {days.map((day) => (
                          <option key={day} value={day}>
                            {t(dayLabel(day))}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label={t("Từ")}>
                      <TimeSelect name="classStart" defaultValue={slot.start} required />
                    </Field>
                    <Field label={t("Đến")}>
                      <TimeSelect name="classEnd" defaultValue={slot.end} required />
                    </Field>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={t(`Xóa buổi học ${index + 1}`)}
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
                  <Plus size={16} />{t(" Thêm lịch học cố định")}</button>
              </section>

              <section className="card stack">
                <SectionTitle detail={t("Thêm các khoảng thời gian bạn có thể làm việc trong tuần.")}>{t("Lịch rảnh")}</SectionTitle>
                <Field
                  label={t("Số buổi có thể làm mỗi tuần")}
                  help={t("Từ 0 đến 7. Điền khi bạn biết số buổi có thể cam kết, kể cả khi ca làm còn linh hoạt.")}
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
                    <Field label={t(`Ngày ${index + 1}`)}>
                      <select name="day" defaultValue={slot.day}>
                        {days.map((day) => (
                          <option key={day} value={day}>
                            {t(dayLabel(day))}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label={t("Từ")}>
                      <TimeSelect name="start" defaultValue={slot.start} required />
                    </Field>
                    <Field label={t("Đến")}>
                      <TimeSelect name="end" defaultValue={slot.end} required />
                    </Field>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={t(`Xóa khoảng giờ ${index + 1}`)}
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
                  <Plus size={16} />{t(" Thêm khoảng giờ")}</button>
              </section>

              <div className="actions profile-save">
                <button className="button primary" disabled={pending}>
                  {t(pending ? "Đang lưu…" : onboarding ? "Lưu điểm xuất phát" : "Lưu hồ sơ")}
                </button>
                {onboarding ? (
                  <button className="button secondary" type="button" onClick={() => setReviewing(false)}>{t("Quay lại bước CV")}</button>
                ) : (
                  <Link className="button secondary" href={origin ? `/jobs/${origin}/match` : updatingCv ? "/" : "/journey"}>{t("Hủy")}</Link>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </ActionForm>
  );
}
