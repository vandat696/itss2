"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Award } from "lucide-react";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { saveGrowthRecord } from "@/backend/journey/GrowthRecordActions";
import { dedupeCanonicalSkills } from "@/shared/matching/SkillDictionary";
import type { ActionState } from "@/shared/FormValidation";
import { readPlanBStorage, removePlanBStorage, writePlanBStorage } from "@/frontend/lib/PlanBBrowserStorage";

const GROWTH_DRAFT_KEY = "growth_record_draft_v1";
const emptySubscribe = () => () => {};

type GrowthDraft = {
  milestoneId: string;
  jobId: string;
  title: string;
  achievedOn: string;
  knowledge: string;
  skillsGained: string;
  experienceGained: string;
  evidenceUrl: string;
};

type MilestoneOption = {
  id: string;
  title: string;
  jobId: string | null;
  targetSkill: string;
  status: string;
};

type JobOption = {
  id: string;
  title: string;
  company: string;
};

export function GrowthRecordForm({
  milestones,
  jobs,
  defaultDate,
}: {
  milestones: MilestoneOption[];
  jobs: JobOption[];
  defaultDate: string;
}) {
  const [milestoneId, setMilestoneId] = useState("");
  const [jobId, setJobId] = useState("");
  const [title, setTitle] = useState("");
  const [achievedOn, setAchievedOn] = useState(defaultDate);
  const [knowledge, setKnowledge] = useState("");
  const [skillsGained, setSkillsGained] = useState("");
  const [experienceGained, setExperienceGained] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [draftDismissed, setDraftDismissed] = useState(false);

  const hasSavedDraft = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(readPlanBStorage<GrowthDraft | null>(GROWTH_DRAFT_KEY, null)),
    () => false,
  );

  useEffect(() => {
    if (!title && !knowledge && !skillsGained && !experienceGained && !evidenceUrl) return;
    writePlanBStorage<GrowthDraft>(GROWTH_DRAFT_KEY, {
      milestoneId,
      jobId,
      title,
      achievedOn,
      knowledge,
      skillsGained,
      experienceGained,
      evidenceUrl,
    });
  }, [milestoneId, jobId, title, achievedOn, knowledge, skillsGained, experienceGained, evidenceUrl]);

  function restoreDraft() {
    const saved = readPlanBStorage<GrowthDraft | null>(GROWTH_DRAFT_KEY, null);
    if (!saved) return;
    setMilestoneId(saved.milestoneId ?? "");
    setJobId(saved.jobId ?? "");
    setTitle(saved.title ?? "");
    setAchievedOn(saved.achievedOn || defaultDate);
    setKnowledge(saved.knowledge ?? "");
    setSkillsGained(saved.skillsGained ?? "");
    setExperienceGained(saved.experienceGained ?? "");
    setEvidenceUrl(saved.evidenceUrl ?? "");
    setDraftDismissed(true);
  }

  async function submitGrowthRecord(previous: ActionState, formData: FormData) {
    const result = await saveGrowthRecord(previous, formData);
    if (!result?.error) removePlanBStorage(GROWTH_DRAFT_KEY);
    return result;
  }

  const normalizedTags = dedupeCanonicalSkills(skillsGained.split(","));

  function handleMilestonePick(selectedId: string) {
    setMilestoneId(selectedId);
    const chosen = milestones.find((item) => item.id === selectedId);
    if (!chosen) return;
    if (!title.trim()) setTitle(chosen.title);
    if (chosen.jobId) setJobId(chosen.jobId);
    if (chosen.targetSkill && !skillsGained.trim()) setSkillsGained(chosen.targetSkill);
  }

  return (
    <section className="card stack" aria-label="Form ghi nhận thành quả">
      <div className="aside-note">
        <span className="tile-icon green"><Award size={19} /></span>
        <div>
          <SectionTitle detail="Ghi nhận kiến thức, kỹ năng, kinh nghiệm và minh chứng sau khi hoàn thành cột mốc để lưu vào Timeline phát triển.">
            Ghi nhận thành quả mới
          </SectionTitle>
        </div>
      </div>

      {hasSavedDraft && !draftDismissed && (
        <div className="notice amber section-heading-row" role="status">
          <span>Có bản nháp thành quả chưa lưu trước đó.</span>
          <div className="actions">
            <button type="button" className="button secondary" onClick={restoreDraft}>
              Khôi phục bản nháp
            </button>
            <button
              type="button"
              className="button quiet"
              onClick={() => {
                removePlanBStorage(GROWTH_DRAFT_KEY);
                setDraftDismissed(true);
              }}
            >
              Bỏ qua
            </button>
          </div>
        </div>
      )}

      <ActionForm action={submitGrowthRecord}>
        {(pending) => (
          <div className="stack">
            <div className="two">
              <Field label="Cột mốc liên quan">
                <select name="milestoneId" value={milestoneId} onChange={(e) => handleMilestonePick(e.target.value)}>
                  <option value="">Không gắn cột mốc cụ thể</option>
                  {milestones.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.status === "COMPLETED" ? "Đã xong" : "Đang mở"})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Vị trí mục tiêu tương ứng">
                <select name="jobId" value={jobId} onChange={(e) => setJobId(e.target.value)}>
                  <option value="">Chung / chưa gắn vị trí</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} — {job.company}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="two">
              <Field label="Tiêu đề thành quả *">
                <input
                  name="title"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Hoàn thành mini-project Todo bằng React"
                />
              </Field>
              <Field label="Ngày thực hiện *">
                <input
                  name="achievedOn"
                  type="date"
                  required
                  min="1900-01-01"
                  max="9999-12-31"
                  value={achievedOn}
                  onChange={(e) => setAchievedOn(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Kiến thức đã học *">
              <textarea
                name="knowledge"
                required
                rows={3}
                value={knowledge}
                onChange={(e) => setKnowledge(e.target.value)}
                placeholder="Ghi ngắn gọn điều cốt lõi bạn đã hiểu và áp dụng được…"
              />
            </Field>

            <Field label="Kỹ năng đạt được" help="Phân cách bằng dấu phẩy. Hệ thống tự chuẩn hóa tên kỹ năng.">
              <input
                name="skillsGained"
                value={skillsGained}
                onChange={(e) => setSkillsGained(e.target.value)}
                placeholder="Ví dụ: React, TypeScript, Git"
              />
            </Field>
            {normalizedTags.length > 0 && (
              <div className="tags">
                {normalizedTags.map((tag) => (
                  <span key={tag} className="tag green">{tag}</span>
                ))}
              </div>
            )}

            <Field label="Kinh nghiệm thực hành tích lũy">
              <textarea
                name="experienceGained"
                rows={2}
                value={experienceGained}
                onChange={(e) => setExperienceGained(e.target.value)}
                placeholder="Ví dụ: Biết tách component, xử lý lỗi API và viết test cơ bản."
              />
            </Field>

            <Field label="URL minh chứng (GitHub, Demo, Bài viết…)" help="Định dạng http:// hoặc https:// hợp lệ.">
              <input
                name="evidenceUrl"
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://github.com/..."
              />
            </Field>

            {milestoneId && (
              <label className="jd-review">
                <input type="checkbox" name="completeMilestone" defaultChecked />
                <span>Đồng thời đánh dấu hoàn thành cột mốc đã chọn</span>
              </label>
            )}

            <div className="actions">
              <button className="button primary" disabled={pending}>
                {pending ? "Đang lưu thành quả…" : "Lưu thành quả vào Timeline"}
              </button>
            </div>
          </div>
        )}
      </ActionForm>
    </section>
  );
}
