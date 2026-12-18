"use client";

import { allChecked, readLevel } from "@/shared/milestones/Level";
import { useState } from "react";
import Link from "next/link";
import type { MilestoneType } from "@prisma/client";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle, dateLabel } from "@/frontend/components/SharedUi";
import { saveMilestone } from "@/backend/milestones/MilestoneActions";
import type { MilestoneWithResult } from "@/backend/milestones/MilestoneService";
import { milestoneLabels, milestoneTemplates, milestoneTypes } from "@/shared/milestones/MilestoneRules";

export function MilestoneForm({ milestone, jobs, back, draft, learning }: {
  milestone: MilestoneWithResult | null; jobs: { id: string; title: string }[]; back: string;
  draft: { jobId?: string; title?: string; type: MilestoneType; career?: string; journeyId?: string; assessmentId?: string };
  learning: { skills: string[]; experience: string; projects: string };
}) {
  const [plan, setPlan] = useState({
    title: milestone?.title ?? draft.title ?? "", type: milestone?.type ?? draft.type,
    description: milestone?.description ?? "", successCriteria: milestone?.successCriteria ?? "",
  });
  const [template, setTemplate] = useState("");
  const level = readLevel(milestone?.learningDraft);
  const [checked, setChecked] = useState(level?.checked ?? []);
  const ready = !level || allChecked(level.steps, checked);
  return <ActionForm action={saveMilestone.bind(null, milestone?.id ?? "", { journeyId: draft.journeyId, assessmentId: draft.assessmentId })}>{(pending) => <>
    {level && <section className="card stack level-checks">
      <input type="hidden" name="checklist" value="1" />
      <SectionTitle detail={level.jobTitle}>{plan.title}</SectionTitle>
      <div className="section-heading-row">
        <strong>Checklist nhiệm vụ</strong>
        <span className="tag green">{checked.length} / {level.steps.length} bước</span>
      </div>
      <progress className="progress" aria-label="Tiến độ nhiệm vụ" value={checked.length} max={level.steps.length} />
      {level.steps.map((step, index) => <label className="level-step" key={index}>
        <input type="checkbox" name="step" value={index} checked={checked.includes(index)}
          disabled={pending || Boolean(milestone?.completedAt)}
          onChange={event => setChecked(event.target.checked ? [...checked, index] : checked.filter(i => i !== index))} />
        <span>{index === level.steps.length - 1 ? plan.successCriteria.trim() || "Ghi lại kết quả và điều đã học." : step}</span>
      </label>)}
      {!milestone?.completedAt && <div className="actions">
        <button name="intent" value="save" className="button secondary" disabled={pending}>Lưu tiến độ</button>
        <button name="intent" value="complete" className="button primary" disabled={pending || !ready}>Hoàn thành level</button>
      </div>}
    </section>}
    <section className="card stack">
    <SectionTitle detail={milestone ? `Tạo ngày ${dateLabel(milestone.createdAt)}` : "Bạn có thể hoàn thành ngay hoặc quay lại ghi nhận sau."}>Thông tin cột mốc</SectionTitle>
    {milestone?.completedAt && <div className="notice green">Đã hoàn thành ngày {dateLabel(milestone.completedAt)}</div>}
    {!milestone && <div className="preview-block stack compact">
      <Field label="Mẫu cột mốc" help="Áp dụng mẫu sẽ thay tên, loại, mô tả và tiêu chí. Bạn có thể sửa trước khi lưu.">
        <select value={template} onChange={(event) => setTemplate(event.target.value)}>
          <option value="">Tự đặt mục tiêu</option>
          {milestoneTemplates.map((item) => <option value={item.type} key={item.type}>{milestoneLabels[item.type]}</option>)}
        </select>
      </Field>
      <button type="button" className="button secondary fit" disabled={!template} onClick={() => {
        const selected = milestoneTemplates.find((item) => item.type === template);
        if (selected) setPlan(selected);
      }}>Áp dụng mẫu</button>
    </div>}
    <Field label="Tên cột mốc"><input name="title" required maxLength={160} value={plan.title} onChange={(event) => setPlan({ ...plan, title: event.target.value })} placeholder="Ví dụ: Ôn lại các thao tác Git cơ bản" /></Field>
    <Field label="Loại cột mốc"><select name="type" value={plan.type} onChange={(event) => setPlan({ ...plan, type: event.target.value as MilestoneType })}>{milestoneTypes.map((type) => <option key={type} value={type}>{milestoneLabels[type]}</option>)}</select></Field>
    <Field label="Nghề nghiệp hướng tới"><input name="career" maxLength={160} defaultValue={milestone?.career ?? draft.career} placeholder="Ví dụ: Lập trình viên Frontend" /></Field>
    <Field label="Hạn hoàn thành" help="Không bắt buộc. Cột mốc đến hạn và quá hạn sẽ được đánh dấu trong hành trình."><input name="dueDate" type="date" min="1900-01-01" max="9999-12-31" defaultValue={milestone?.dueDate ?? ""} /></Field>
    <Field label="Mô tả"><textarea name="description" rows={3} value={plan.description} onChange={(event) => setPlan({ ...plan, description: event.target.value })} /></Field>
    <Field label="Tiêu chí hoàn thành"><textarea name="successCriteria" rows={2} maxLength={4000} value={plan.successCriteria} onChange={(event) => setPlan({ ...plan, successCriteria: event.target.value })} placeholder="Ví dụ: Hoàn thành một bài thực hành và ghi lại kết quả" /></Field>
    <Field label="Tin tuyển dụng liên quan"><select name="job" defaultValue={milestone?.jobId ?? draft.jobId ?? ""}><option value="">Không liên kết</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></Field>
    </section>
    <section className="card stack">
    <SectionTitle detail="Thành quả xuất hiện trong hành trình khi bạn hoàn thành cột mốc.">Thành quả học tập</SectionTitle>
    <Field label="Điều đã học" help="Bạn có thể ghi kỹ năng đã luyện, kiến thức mới hoặc việc mình muốn làm tiếp."><textarea name="learned" rows={4} defaultValue={milestone?.learned} /></Field>
    <Field label="Kỹ năng đã luyện" help="Phân cách bằng dấu phẩy."><input name="learnedSkills" defaultValue={learning.skills.join(", ")} /></Field>
    <Field label="Kinh nghiệm đã tích lũy"><textarea name="learnedExperience" rows={2} maxLength={4000} defaultValue={learning.experience} /></Field>
    <Field label="Kết quả dự án"><textarea name="learnedProjects" rows={2} maxLength={4000} defaultValue={learning.projects} /></Field>
    </section>
    <div className="actions"><button name="intent" value="save" disabled={pending} className={`button ${milestone && !milestone.completedAt ? "secondary" : "primary"}`}>{pending ? "Đang lưu…" : "Lưu cột mốc"}</button>
      {!milestone?.completedAt && <button name="intent" value="complete" disabled={pending || !ready} className={`button ${milestone ? "primary" : "secondary"}`}>Hoàn thành và lưu ghi nhận</button>}
      <Link href={back} className="button quiet">Hủy</Link>
    </div>
    {milestone && <button type="submit" name="intent" value="delete" disabled={pending} formNoValidate className="text-link delete-button fit" onClick={(event) => {
      if (!window.confirm("Xóa cột mốc này? Nhật ký hoàn thành trước đây sẽ được giữ lại.")) event.preventDefault();
    }}>Xóa cột mốc</button>}
  </>}</ActionForm>;
}
