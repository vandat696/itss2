"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Job } from "@/backend/jobs/JobPostingQueries";
import { categoryLabels, criterionLabels } from "./JobRequirementLabels";
import { saveJob } from "@/backend/jobs/JobPostingActions";
import { criteria, normalize, requirementTypes } from "@/shared/matching/JobMatchingRules";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { JDImporter } from "./JobDescriptionImporter";
import { jobTypes, jobLabels } from "@/shared/jobs/JobTypes";

type Draft = Pick<Job["requirements"][number], "kind" | "type" | "value" | "sourceText" | "reviewed"> & { key: number };

export function JobForm({ job }: { job: Job | null }) {
  const [items, setItems] = useState<Draft[]>(() => (job?.requirements ?? []).map((item, key) => ({ ...item, key })));
  const [nextKey, setNextKey] = useState(items.length);
  const changeItem = (key: number, change: Partial<Draft>) => setItems(items.map((item) => item.key === key ? { ...item, ...change, reviewed: item.sourceText ? false : item.reviewed } : item));
  return <ActionForm action={saveJob.bind(null, job?.id ?? "")}>{(pending) => <section className="card stack">
    <SectionTitle>Thông tin công việc</SectionTitle>
    <div className="two"><Field label="Tên vị trí"><input name="title" required defaultValue={job?.title} /></Field>
    <Field label="Doanh nghiệp"><input name="company" required defaultValue={job?.company} /></Field>
    <Field label="Chuyên ngành"><input name="major" defaultValue={job?.major} /></Field>
    <Field label="Loại công việc"><select name="type" defaultValue={job?.type}>
      {jobTypes.map((type) => <option key={type} value={type}>{jobLabels[type]}</option>)}
    </select></Field></div>
    <Field label="Mô tả công việc"><textarea name="description" rows={3} defaultValue={job?.description} /></Field>
    <div className="two"><Field label="Lịch làm việc"><input name="schedule" defaultValue={job?.schedule} /></Field>
    <Field label="Kinh nghiệm"><input name="experience" defaultValue={job?.experience} /></Field></div>
    <Field label="Liên kết ứng tuyển gốc"><input name="applyUrl" type="url" defaultValue={job?.applyUrl ?? ""} placeholder="https://…" /></Field>
    <JDImporter initialText={job?.jdText ?? ""} remaining={30 - items.length} onTextChange={() => setItems(items.map((item) => item.sourceText ? { ...item, reviewed: false } : item))} onAdd={(suggestions) => {
      const exists = new Set(items.map((item) => `${item.kind}:${item.type}:${normalize(item.value)}`));
      const added = suggestions.filter((item) => !exists.has(`${item.kind}:${item.type}:${normalize(item.value)}`));
      setItems([...items, ...added.map((item, index) => ({ ...item, key: nextKey + index, reviewed: false }))]);
      setNextKey(nextKey + added.length);
      return added.length;
    }} />
    <div className="divider" />
    <SectionTitle detail="Nếu chưa biết mức độ quan trọng, hãy chọn Chưa rõ. Với lịch, nhập 2 09:00-12:00 (8 là Chủ nhật). Với kinh nghiệm, nhập số tháng. Với số buổi, nhập số buổi tối thiểu mỗi tuần (1–7).">Các yêu cầu tuyển dụng</SectionTitle>
    {!items.length && <p className="muted">Chưa có tiêu chí. Bạn vẫn có thể lưu tin để bổ sung sau.</p>}
    {items.some((item) => item.sourceText && !item.reviewed) && <p className="notice amber">Còn {items.filter((item) => item.sourceText && !item.reviewed).length} gợi ý chưa xác nhận. Bạn có thể lưu nháp; trước khi đánh giá, hãy kiểm tra và xác nhận từng mục.</p>}
    {items.map((item, index) => <fieldset className="requirement stack" key={item.key}>
      <legend>Tiêu chí {index + 1}</legend>
      <div className="two"><Field label="Mức độ"><select name="category" value={item.type} onChange={(event) => changeItem(item.key, { type: event.target.value as Draft["type"] })}>{requirementTypes.map((type) => <option key={type} value={type}>{categoryLabels[type]}</option>)}</select></Field>
      <Field label="Đối chiếu"><select name="criterion" value={item.kind} onChange={(event) => changeItem(item.key, { kind: event.target.value as Draft["kind"] })}>{criteria.map((kind) => <option key={kind} value={kind}>{criterionLabels[kind]}</option>)}</select></Field></div>
      <div className="with-button"><Field label="Nội dung yêu cầu"><input name="value" value={item.value} onChange={(event) => changeItem(item.key, { value: event.target.value })} required maxLength={160} /></Field><button className="icon-button" type="button" aria-label={`Xóa tiêu chí ${index + 1}`} onClick={() => setItems(items.filter(({ key }) => key !== item.key))}><Trash2 size={17} /></button></div>
      <input type="hidden" name="sourceText" value={item.sourceText} /><input type="hidden" name="reviewed" value={String(item.reviewed)} />
      {item.sourceText && <><blockquote className="jd-source"><span>Trích JD gốc</span>{item.sourceText}</blockquote><label className="jd-review"><input type="checkbox" aria-label={`Đã kiểm tra tiêu chí ${index + 1}`} checked={item.reviewed} onChange={(event) => setItems(items.map((row) => row.key === item.key ? { ...row, reviewed: event.target.checked } : row))} /><span>Đã kiểm tra nội dung và mức độ với JD gốc</span></label></>}
    </fieldset>)}
    <button className="button secondary fit" type="button" disabled={items.length >= 30} onClick={() => { setItems([...items, { key: nextKey, kind: "SKILL", type: "UNCLEAR", value: "", sourceText: "", reviewed: false }]); setNextKey(nextKey + 1); }}><Plus size={16} /> Thêm tiêu chí</button>
    <div className="actions"><button className="button primary" disabled={pending} name="intent" value="confirm">Xác nhận yêu cầu và xem mức độ phù hợp</button>
    <button className="button secondary" disabled={pending} name="intent" value="draft">Lưu tin</button></div>
    {job && <a className="text-link" href={`/applications/new?job=${encodeURIComponent(job.id)}`}>Đã nộp hồ sơ? Theo dõi đơn ứng tuyển →</a>}
  </section>}</ActionForm>;
}
