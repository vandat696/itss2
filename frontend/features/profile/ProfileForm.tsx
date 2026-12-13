"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CheckCircle2, FileSearch, Plus, Trash2, UploadCloud } from "lucide-react";
import type { Profile } from "@/backend/profile/ProfileData";
import { saveProfile } from "@/backend/profile/ProfileActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { days, dayLabel, type Slot } from "@/shared/matching/JobMatchingRules";
import type { ActionState } from "@/shared/FormValidation";
import { maxCvSizeBytes } from "@/shared/profile/CvUploadRules";
import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";
import { parseOptionalNonNegativeInt, validateProfileDraft } from "@/shared/profile/ProfileValidation";
import { PLAN_B_PROFILE_ID, type CvExtractionResult } from "@/shared/planb/PlanBTypes";
import { readPlanBStorage, removePlanBStorage, writePlanBStorage } from "@/frontend/lib/PlanBBrowserStorage";

type KeyedSlot = Slot & { key: number };

type ProfileDraftStorage = {
  major: string;
  year: string;
  skills: string;
  experience: string;
  months: string;
  projects: string;
  sessionsPerWeek: string;
  availability: Slot[];
  classSchedule: Slot[];
};

const DRAFT_KEY = "profile_draft_v1";
const emptySubscribe = () => () => {};

function toKeyedSlots(list: Slot[], startKey = 0): KeyedSlot[] {
  return list.map((slot, index) => ({ ...slot, key: startKey + index }));
}

export function ProfileForm({ profile, origin }: { profile: Profile | null; origin: string }) {
  const [major, setMajor] = useState(profile?.major ?? "");
  const [year, setYear] = useState(profile?.year ?? "");
  const [skills, setSkills] = useState(profile?.skills.join(", ") ?? "");
  const [experience, setExperience] = useState(profile?.experience ?? "");
  const [months, setMonths] = useState(profile?.months !== null && profile?.months !== undefined ? String(profile.months) : "");
  const [projects, setProjects] = useState(profile?.projects ?? "");
  const [sessionsPerWeek, setSessionsPerWeek] = useState(
    profile?.sessionsPerWeek !== null && profile?.sessionsPerWeek !== undefined ? String(profile.sessionsPerWeek) : "",
  );
  const [slots, setSlots] = useState<KeyedSlot[]>(() => toKeyedSlots(profile?.availability ?? [], 0));
  const [classSlots, setClassSlots] = useState<KeyedSlot[]>(() => toKeyedSlots(profile?.classSchedule ?? [], 100));
  const [nextKey, setNextKey] = useState(200);
  const [filename, setFilename] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractionFeedback, setExtractionFeedback] = useState<CvExtractionResult | null>(null);
  const [extractionError, setExtractionError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [draftDismissed, setDraftDismissed] = useState(false);
  const hasSavedDraft = useSyncExternalStore(
    emptySubscribe,
    () => !profile && Boolean(readPlanBStorage<ProfileDraftStorage | null>(DRAFT_KEY, null)),
    () => false,
  );

  function restoreDraft() {
    const saved = readPlanBStorage<ProfileDraftStorage | null>(DRAFT_KEY, null);
    if (!saved) return;
    setMajor(saved.major ?? "");
    setYear(saved.year ?? "");
    setSkills(saved.skills ?? "");
    setExperience(saved.experience ?? "");
    setMonths(saved.months ?? "");
    setProjects(saved.projects ?? "");
    setSessionsPerWeek(saved.sessionsPerWeek ?? "");
    setSlots(toKeyedSlots(saved.availability ?? [], 0));
    setClassSlots(toKeyedSlots(saved.classSchedule ?? [], 100));
    setDraftDismissed(true);
  }

  useEffect(() => {
    if (!major && !year && !skills && !experience && !projects && !slots.length && !classSlots.length) return;
    writePlanBStorage<ProfileDraftStorage>(DRAFT_KEY, {
      major,
      year,
      skills,
      experience,
      months,
      projects,
      sessionsPerWeek,
      availability: slots.map(({ day, start, end }) => ({ day, start, end })),
      classSchedule: classSlots.map(({ day, start, end }) => ({ day, start, end })),
    });
  }, [major, year, skills, experience, months, projects, sessionsPerWeek, slots, classSlots]);

  const parsedSkills = dedupeCanonicalSkills(skills.split(","));

  async function handleExtractCv() {
    if (!selectedFile) return;
    setExtracting(true);
    setExtractionError("");
    setExtractionFeedback(null);
    try {
      const formData = new FormData();
      formData.append("cv", selectedFile);
      const response = await fetch("/api/cv/extract", { method: "POST", body: formData });
      const payload = (await response.json()) as CvExtractionResult & { error?: string };
      if (!response.ok) {
        setExtractionError(payload.error ?? "Không thể trích xuất CV. Bạn có thể nhập thủ công trên biểu mẫu.");
        return;
      }
      setExtractionFeedback(payload);
      if (payload.extracted.major && !major.trim()) {
        setMajor(payload.extracted.major);
      }
      if (payload.extracted.skills.length) {
        const merged = dedupeCanonicalSkills([...parsedSkills, ...payload.extracted.skills]);
        setSkills(merged.join(", "));
      }
      if (payload.extracted.months !== undefined && payload.extracted.months !== null && !months.trim()) {
        setMonths(String(payload.extracted.months));
      }
      if (payload.extracted.experienceSnippet && !experience.trim()) {
        setExperience(payload.extracted.experienceSnippet);
      }
      if (payload.extracted.projectsSnippet && !projects.trim()) {
        setProjects(payload.extracted.projectsSnippet);
      }
    } catch {
      setExtractionError("Lỗi kết nối khi trích xuất CV. Dữ liệu bạn đã nhập vẫn được giữ nguyên.");
    } finally {
      setExtracting(false);
    }
  }

  function openConfirmation() {
    const check = validateProfileDraft({
      major,
      year,
      skills: parsedSkills,
      experience,
      projects,
      months: parseOptionalNonNegativeInt(months),
      sessionsPerWeek: parseOptionalNonNegativeInt(sessionsPerWeek),
      availability: slots.map(({ day, start, end }) => ({ day, start, end })),
      classSchedule: classSlots.map(({ day, start, end }) => ({ day, start, end })),
    });
    if (!check.ok) {
      setPreviewError(check.error);
      setConfirming(false);
      return;
    }
    setPreviewError("");
    setConfirming(true);
  }

  async function submitProfile(previous: ActionState, data: FormData) {
    const cv = data.get("cv");
    if (cv instanceof File) {
      if (!cv.name && !cv.size) data.delete("cv");
      if (cv.size > maxCvSizeBytes) {
        return { error: "CV vượt quá 5 MB. Bạn có thể chọn tệp nhỏ hơn hoặc bỏ tệp để lưu thủ công." };
      }
    }
    const result = await saveProfile(origin, previous, data);
    if (!result?.error) removePlanBStorage(DRAFT_KEY);
    return result;
  }

  return (
    <ActionForm action={submitProfile}>
      {(pending) => (
        <>
          {hasSavedDraft && !draftDismissed && (
            <div className="notice amber section-heading-row" role="status">
              <span>Có bản nháp hồ sơ Phương án B đã lưu tạm trên trình duyệt.</span>
              <div className="actions">
                <button type="button" className="button secondary" onClick={restoreDraft}>
                  Khôi phục bản nháp
                </button>
                <button
                  type="button"
                  className="button quiet"
                  onClick={() => {
                    removePlanBStorage(DRAFT_KEY);
                    setDraftDismissed(true);
                  }}
                >
                  Bỏ qua
                </button>
              </div>
            </div>
          )}
          <section className="card stack">
            <SectionTitle detail="Điền thông tin thủ công đầy đủ kể cả khi bạn chưa có CV. Các trường có dấu * là bắt buộc.">
              Thông tin cơ bản
            </SectionTitle>
            <div className="two">
              <Field label="Chuyên ngành *">
                <input
                  name="major"
                  required
                  value={major}
                  onChange={(event) => setMajor(event.target.value)}
                  placeholder="Ví dụ: Công nghệ thông tin"
                />
              </Field>
              <Field label="Khóa / Năm học">
                <input
                  name="year"
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  placeholder="Ví dụ: Năm 3"
                />
              </Field>
            </div>
            <Field label="Kỹ năng" help="Phân cách bằng dấu phẩy. Hệ thống sẽ chuẩn hóa và loại bỏ kỹ năng trùng.">
              <input
                name="skills"
                value={skills}
                onChange={(event) => setSkills(event.target.value)}
                placeholder="Ví dụ: HTML, React, Git"
              />
            </Field>
            <div className="tags">
              {parsedSkills.map((skill) => (
                <span className="tag" key={skill}>{skill}</span>
              ))}
            </div>
            <Field label="Kinh nghiệm">
              <textarea
                name="experience"
                rows={3}
                value={experience}
                onChange={(event) => setExperience(event.target.value)}
                placeholder="Công việc, hoạt động hoặc kinh nghiệm liên quan"
              />
            </Field>
            <div className="two">
              <Field
                label="Số tháng kinh nghiệm"
                help="Nhập 0 nếu chưa có kinh nghiệm. Để trống nếu chưa xác định."
              >
                <input
                  type="number"
                  min="0"
                  max="600"
                  name="months"
                  value={months}
                  onChange={(event) => setMonths(event.target.value)}
                />
              </Field>
              <Field
                label="Số buổi có thể làm việc / tuần (0–7)"
                help="Dùng để kiểm tra mức độ đáp ứng số buổi của tin tuyển dụng."
              >
                <input
                  type="number"
                  min="0"
                  max="7"
                  name="sessionsPerWeek"
                  value={sessionsPerWeek}
                  onChange={(event) => setSessionsPerWeek(event.target.value)}
                  placeholder="Ví dụ: 3"
                />
              </Field>
            </div>
            <Field label="Dự án cá nhân">
              <textarea
                name="projects"
                rows={3}
                value={projects}
                onChange={(event) => setProjects(event.target.value)}
                placeholder="Ví dụ: Xây dựng website cho câu lạc bộ"
              />
            </Field>
          </section>

          <section className="card stack">
            <SectionTitle detail="Khai báo các khung giờ bận học trên trường để cảnh báo xung đột lịch làm việc.">
              Lịch học cố định
            </SectionTitle>
            {classSlots.length === 0 && (
              <p className="muted">Chưa khai báo lịch học. Bạn có thể thêm để kiểm tra trùng ca làm.</p>
            )}
            {classSlots.map((slot, index) => (
              <div className="slot" key={slot.key}>
                <Field label={`Buổi học ${index + 1}`}>
                  <select
                    name="classDay"
                    value={slot.day}
                    onChange={(event) =>
                      setClassSlots(
                        classSlots.map((item) =>
                          item.key === slot.key ? { ...item, day: Number(event.target.value) } : item,
                        ),
                      )
                    }
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>{dayLabel(day)}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Từ">
                  <input
                    name="classStart"
                    type="time"
                    value={slot.start}
                    onChange={(event) =>
                      setClassSlots(
                        classSlots.map((item) =>
                          item.key === slot.key ? { ...item, start: event.target.value } : item,
                        ),
                      )
                    }
                    required
                  />
                </Field>
                <Field label="Đến">
                  <input
                    name="classEnd"
                    type="time"
                    value={slot.end}
                    onChange={(event) =>
                      setClassSlots(
                        classSlots.map((item) =>
                          item.key === slot.key ? { ...item, end: event.target.value } : item,
                        ),
                      )
                    }
                    required
                  />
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
              <Plus size={16} /> Thêm lịch học
            </button>
          </section>

          <section className="card stack">
            <SectionTitle detail="Thêm các khoảng thời gian bạn có thể đi làm trong tuần.">
              Giờ rảnh có thể làm việc
            </SectionTitle>
            {slots.map((slot, index) => (
              <div className="slot" key={slot.key}>
                <Field label={`Ngày ${index + 1}`}>
                  <select
                    name="day"
                    value={slot.day}
                    onChange={(event) =>
                      setSlots(
                        slots.map((item) =>
                          item.key === slot.key ? { ...item, day: Number(event.target.value) } : item,
                        ),
                      )
                    }
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>{dayLabel(day)}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Từ">
                  <input
                    name="start"
                    type="time"
                    value={slot.start}
                    onChange={(event) =>
                      setSlots(
                        slots.map((item) =>
                          item.key === slot.key ? { ...item, start: event.target.value } : item,
                        ),
                      )
                    }
                    required
                  />
                </Field>
                <Field label="Đến">
                  <input
                    name="end"
                    type="time"
                    value={slot.end}
                    onChange={(event) =>
                      setSlots(
                        slots.map((item) =>
                          item.key === slot.key ? { ...item, end: event.target.value } : item,
                        ),
                      )
                    }
                    required
                  />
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

          <section className="card stack">
            <SectionTitle detail="Hỗ trợ tệp PDF (có text) hoặc DOCX tối đa 5 MB. Hệ thống không tự suy diễn thông tin bị thiếu và luôn cho phép bạn sửa tay.">
              Tải lên CV & Trích xuất thông tin
            </SectionTitle>
            <label className="upload">
              <UploadCloud size={25} />
              <span>{filename || "Chọn tệp PDF hoặc DOCX"}</span>
              <input
                name="cv"
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => {
                  const picked = event.target.files?.[0] ?? null;
                  setSelectedFile(picked);
                  setFilename(picked?.name ?? "");
                  setExtractionError("");
                  setExtractionFeedback(null);
                }}
              />
            </label>
            {filename && (
              <div className="actions">
                <button
                  type="button"
                  className="button secondary fit"
                  disabled={extracting || !selectedFile}
                  onClick={handleExtractCv}
                >
                  <FileSearch size={16} /> {extracting ? "Đang trích xuất CV…" : "Trích xuất thông tin từ CV"}
                </button>
                <button
                  type="button"
                  className="button quiet fit"
                  onClick={(event) => {
                    const file = event.currentTarget.form?.elements.namedItem("cv");
                    if (file instanceof HTMLInputElement) file.value = "";
                    setSelectedFile(null);
                    setFilename("");
                    setExtractionError("");
                    setExtractionFeedback(null);
                  }}
                >
                  Bỏ tệp đã chọn
                </button>
              </div>
            )}
            {extractionError && (
              <p className="notice amber" role="alert">{extractionError}</p>
            )}
            {extractionFeedback && (
              <div className={`notice ${extractionFeedback.status === "EXTRACTED" ? "green" : "amber"}`} role="status">
                <strong>
                  {extractionFeedback.status === "EXTRACTED"
                    ? `Đã trích xuất từ ${extractionFeedback.fileName} (${extractionFeedback.extracted.skills.length} kỹ năng đã chuẩn hóa)`
                    : `Cần nhập/sửa thủ công cho ${extractionFeedback.fileName}`}
                </strong>
                {extractionFeedback.warnings.length > 0 && (
                  <ul style={{ margin: "6px 0 0 18px", padding: 0 }}>
                    {extractionFeedback.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {previewError && (
            <p className="notice amber" role="alert">{previewError}</p>
          )}

          {confirming && (
            <section className="card stack" aria-label="Xác nhận thông tin hồ sơ">
              <div className="aside-note">
                <span className="tile-icon green"><CheckCircle2 size={19} /></span>
                <div>
                  <h2>Xác nhận hồ sơ trước khi lưu</h2>
                  <p>Mã hồ sơ Phương án B: <strong>{profile?.id ?? PLAN_B_PROFILE_ID}</strong></p>
                </div>
              </div>
              <dl className="metrics">
                <div><dt>Chuyên ngành</dt><dd>{major}</dd></div>
                <div><dt>Khóa / Năm học</dt><dd>{year || "Chưa khai báo"}</dd></div>
                <div><dt>Kỹ năng ({parsedSkills.length})</dt><dd>{parsedSkills.join(", ") || "Chưa khai báo"}</dd></div>
                <div><dt>Kinh nghiệm</dt><dd>{months !== "" ? `${months} tháng` : "Chưa xác định"}</dd></div>
                <div><dt>Số buổi / tuần</dt><dd>{sessionsPerWeek !== "" ? `${sessionsPerWeek} buổi` : "Chưa khai báo"}</dd></div>
                <div>
                  <dt>Lịch học</dt>
                  <dd>
                    {classSlots.length
                      ? classSlots.map((slot) => `${dayLabel(slot.day)} ${slot.start}–${slot.end}`).join("; ")
                      : "Không có"}
                  </dd>
                </div>
                <div>
                  <dt>Giờ rảnh</dt>
                  <dd>
                    {slots.length
                      ? slots.map((slot) => `${dayLabel(slot.day)} ${slot.start}–${slot.end}`).join("; ")
                      : "Chưa khai báo"}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <div className="actions">
            <button type="button" className="button secondary" onClick={openConfirmation}>
              {confirming ? "Cập nhật bản xem lại" : "Xem lại & xác nhận hồ sơ"}
            </button>
            <button className="button primary" disabled={pending}>
              {pending ? "Đang lưu…" : "Lưu hồ sơ"}
            </button>
            <Link className="button quiet" href={origin ? `/jobs/${origin}/match` : "/journey"}>
              Hủy
            </Link>
          </div>
        </>
      )}
    </ActionForm>
  );
}
