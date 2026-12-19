"use client";

import { useT } from "@/frontend/i18n/useT";
import { allChecked, readLevel } from "@/shared/milestones/Level";
import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import type { MilestoneType } from "@prisma/client";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle, dateLabel } from "@/frontend/components/SharedUi";
import { saveMilestone } from "@/backend/milestones/MilestoneActions";
import type { MilestoneWithResult } from "@/backend/milestones/MilestoneService";
import { defaultCriteria, defaultDeadline, milestoneLabels, milestoneTemplates, milestoneTypes } from "@/shared/milestones/MilestoneRules";

export function MilestoneForm({ milestone, jobs, back, draft, learning }: {
  milestone: MilestoneWithResult | null; jobs: { id: string; title: string }[]; back: string;
  draft: { jobId?: string; title?: string; type: MilestoneType; career?: string; journeyId?: string; assessmentId?: string };
  learning: { skills: string[]; experience: string; projects: string };
}) {
  const t = useT();
  const [plan, setPlan] = useState({
    title: milestone?.title ?? draft.title ?? "", type: milestone?.type ?? draft.type,
    description: milestone?.description ?? "", successCriteria: milestone?.successCriteria || t(defaultCriteria(milestone?.type ?? draft.type)),
  });
  const [template, setTemplate] = useState("");
  const level = readLevel(milestone?.learningDraft);
  const [checked, setChecked] = useState(level?.checked ?? []);
  const ready = !level || allChecked(level.steps, checked);
  return <ActionForm action={saveMilestone.bind(null, milestone?.id ?? "", { journeyId: draft.journeyId, assessmentId: draft.assessmentId })}>{(pending) => <>
    {level && <section className="card stack level-checks">
      <input type="hidden" name="checklist" value="1" />
      <SectionTitle detail={t(level.jobTitle)}>{plan.title}</SectionTitle>
      <div className="section-heading-row">
        <strong>{t("Checklist nhiệm vụ")}</strong>
        <span className="tag green">{checked.length} / {level.steps.length}{t(" bước")}</span>
      </div>
      <progress className="progress" aria-label={t("Tiến độ nhiệm vụ")} value={checked.length} max={level.steps.length} />
      {level.steps.map((step, index) => <label className="level-step" key={index}>
        <input type="checkbox" name="step" value={index} checked={checked.includes(index)}
          disabled={pending || Boolean(milestone?.completedAt)}
          onChange={event => setChecked(event.target.checked ? [...checked, index] : checked.filter(i => i !== index))} />
        <span>{t(index === level.steps.length - 1 ? plan.successCriteria.trim() || "Ghi lại kết quả và điều đã học." : step)}</span>
      </label>)}
      {!milestone?.completedAt && <div className="actions">
        <button name="intent" value="save" className="button secondary" disabled={pending}>{t("Lưu tiến độ")}</button>
        <button name="intent" value="complete" className="button primary" disabled={pending || !ready}>{t("Hoàn thành level")}</button>
        {milestone && (
          <button
            type="submit"
            name="intent"
            value="delete"
            disabled={pending}
            formNoValidate
            className="button danger-outline milestone-delete-btn"
            onClick={(event) => {
              if (!window.confirm(t("Xóa nhiệm vụ chưa hoàn thành này khỏi cây kinh nghiệm?"))) event.preventDefault();
            }}
          >
            <Trash2 size={16} aria-hidden="true" />
            {t("Xóa nhiệm vụ")}
          </button>
        )}
      </div>}
    </section>}
    <section className="card stack">
    <SectionTitle detail={t(milestone ? `Tạo ngày ${dateLabel(milestone.createdAt, t.locale)}` : "Bạn có thể hoàn thành ngay hoặc quay lại ghi nhận sau.")}>{t("Thông tin cột mốc")}</SectionTitle>
    {milestone?.completedAt && <div className="notice green">{t("Đã hoàn thành ngày ")}{t(dateLabel(milestone.completedAt, t.locale))}</div>}
    {!milestone && <div className="preview-block stack compact">
      <Field label={t("Mẫu cột mốc")} help={t("Áp dụng mẫu sẽ thay tên, loại, mô tả và tiêu chí. Bạn có thể sửa trước khi lưu.")}>
        <select value={template} onChange={(event) => setTemplate(event.target.value)}>
          <option value="">{t("Tự đặt mục tiêu")}</option>
          {milestoneTemplates.map((item) => <option value={item.type} key={item.type}>{t(milestoneLabels[item.type])}</option>)}
        </select>
      </Field>
      <button type="button" className="button secondary fit" disabled={!template} onClick={() => {
        const selected = milestoneTemplates.find((item) => item.type === template);
        if (selected) setPlan({ ...selected, successCriteria: t(selected.successCriteria) });
      }}>{t("Áp dụng mẫu")}</button>
    </div>}
    <Field label={t("Tên cột mốc")}><input name="title" required maxLength={160} value={plan.title} onChange={(event) => setPlan({ ...plan, title: event.target.value })} placeholder={t("Ví dụ: Ôn lại các thao tác Git cơ bản")} /></Field>
    <Field label={t("Loại cột mốc")}><select name="type" value={plan.type} onChange={(event) => {
      const type = event.target.value as MilestoneType;
      const useDefault = !plan.successCriteria.trim() || plan.successCriteria === t(defaultCriteria(plan.type));
      setPlan({ ...plan, type, successCriteria: useDefault ? t(defaultCriteria(type)) : plan.successCriteria });
    }}>{milestoneTypes.map((type) => <option key={type} value={type}>{t(milestoneLabels[type])}</option>)}</select></Field>
    <Field label={t("Nghề nghiệp hướng tới")}><input name="career" maxLength={160} defaultValue={milestone?.career ?? draft.career} placeholder={t("Ví dụ: Lập trình viên Frontend")} /></Field>
    <Field label={t("Hạn hoàn thành")}><input required name="dueDate" type="date" min="1900-01-01" max="9999-12-31" defaultValue={milestone?.dueDate ?? defaultDeadline()} /></Field>
    <Field label={t("Mô tả")}><textarea name="description" rows={3} value={plan.description} onChange={(event) => setPlan({ ...plan, description: event.target.value })} /></Field>
    <Field label={t("Tiêu chí hoàn thành")}><textarea required name="successCriteria" rows={2} maxLength={4000} value={plan.successCriteria} onChange={(event) => setPlan({ ...plan, successCriteria: event.target.value })} placeholder={t("Ví dụ: Hoàn thành một bài thực hành và ghi lại kết quả")} /></Field>
    <Field label={t("Tin tuyển dụng liên quan")}><select name="job" defaultValue={milestone?.jobId ?? draft.jobId ?? ""}><option value="">{t("Không liên kết")}</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></Field>
    </section>
    <section className="card stack">
    <SectionTitle detail={t("Thành quả xuất hiện trong hành trình khi bạn hoàn thành cột mốc.")}>{t("Thành quả học tập")}</SectionTitle>
    <Field label={t("Điều đã học")} help={t("Bạn có thể ghi kỹ năng đã luyện, kiến thức mới hoặc việc mình muốn làm tiếp.")}><textarea name="learned" rows={4} defaultValue={milestone?.learned} /></Field>
    <Field label={t("Kỹ năng đã luyện")} help={t("Phân cách bằng dấu phẩy.")}><input name="learnedSkills" defaultValue={learning.skills.join(", ")} /></Field>
    <Field label={t("Kinh nghiệm đã tích lũy")}><textarea name="learnedExperience" rows={2} maxLength={4000} defaultValue={learning.experience} /></Field>
    <Field label={t("Kết quả dự án")}><textarea name="learnedProjects" rows={2} maxLength={4000} defaultValue={learning.projects} /></Field>
    </section>
    <div className="actions"><button name="intent" value="save" disabled={pending} className={`button ${milestone && !milestone.completedAt ? "secondary" : "primary"}`}>{t(pending ? "Đang lưu…" : "Lưu cột mốc")}</button>
      {!milestone?.completedAt && <button name="intent" value="complete" disabled={pending || !ready} className={`button ${milestone ? "primary" : "secondary"}`}>{t("Hoàn thành và lưu ghi nhận")}</button>}
      {milestone && !milestone.completedAt && !level && (
        <button
          type="submit"
          name="intent"
          value="delete"
          disabled={pending}
          formNoValidate
          className="button danger-outline milestone-delete-btn"
          onClick={(event) => {
            if (!window.confirm(t("Xóa cột mốc chưa hoàn thành này?"))) event.preventDefault();
          }}
        >
          <Trash2 size={16} aria-hidden="true" />
          {t("Xóa cột mốc")}
        </button>
      )}
      <Link href={back} className="button quiet">{t("Hủy")}</Link>
    </div>
    {milestone && (milestone.completedAt || level) && <button type="submit" name="intent" value="delete" disabled={pending} formNoValidate className="text-link delete-button fit" onClick={(event) => {
      if (!window.confirm("Xóa cột mốc này? Nhật ký hoàn thành trước đây sẽ được giữ lại.")) event.preventDefault();
    }}>{t("Xóa cột mốc")}</button>}
  </>}</ActionForm>;
}
