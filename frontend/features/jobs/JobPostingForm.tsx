"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Job } from "@/backend/jobs/JobPostingQueries";
import { categoryLabels, criterionLabels } from "./JobRequirementLabels";
import { saveJob } from "@/backend/jobs/JobPostingActions";
import { criteria, normalize, parseSlot, requirementTypes } from "@/shared/matching/JobMatchingRules";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { JDImporter } from "./JobDescriptionImporter";
import { jobTypes, jobLabels } from "@/shared/jobs/JobTypes";

type Draft = Pick<Job["requirements"][number], "kind" | "type" | "value" | "sourceText" | "reviewed"> & { key: number };

export function JobForm({ job }: { job: Job | null }) {
  const [items, setItems] = useState<Draft[]>(() => (job?.requirements ?? []).map((item, key) => ({ ...item, key })));
  const [nextKey, setNextKey] = useState(items.length);
  const [sourceUrl, setSourceUrl] = useState(job?.sourceUrl ?? job?.applyUrl ?? "");
  const [sessionsPerWeek, setSessionsPerWeek] = useState(
    job?.sessionsPerWeek !== null && job?.sessionsPerWeek !== undefined ? String(job.sessionsPerWeek) : "",
  );
  const [jdPreview, setJdPreview] = useState(job?.jdText ?? "");

  const changeItem = (key: number, change: Partial<Draft>) =>
    setItems(
      items.map((item) =>
        item.key === key ? { ...item, ...change, reviewed: item.sourceText ? false : item.reviewed } : item,
      ),
    );

  const unreviewedCount = items.filter((item) => item.sourceText && !item.reviewed).length;

  return (
    <ActionForm action={saveJob.bind(null, job?.id ?? "")}>
      {(pending) => (
        <div className="stack">
          <section className="card stack">
            <SectionTitle detail="Kiểm tra thông tin chung, số buổi yêu cầu và đường dẫn nguồn JD trước khi xác nhận.">
              Thông tin công việc
            </SectionTitle>
            <div className="two">
              <Field label="Tên vị trí">
                <input name="title" required defaultValue={job?.title} />
              </Field>
              <Field label="Doanh nghiệp">
                <input name="company" required defaultValue={job?.company} />
              </Field>
              <Field label="Chuyên ngành">
                <input name="major" defaultValue={job?.major} />
              </Field>
              <Field label="Loại công việc">
                <select name="type" defaultValue={job?.type}>
                  {jobTypes.map((type) => (
                    <option key={type} value={type}>{jobLabels[type]}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Mô tả công việc">
              <textarea name="description" rows={3} defaultValue={job?.description} />
            </Field>
            <div className="two">
              <Field label="Lịch làm việc">
                <input name="schedule" defaultValue={job?.schedule} placeholder="Ví dụ: Thứ 2, 09:00–12:00" />
              </Field>
              <Field label="Số buổi yêu cầu / tuần (0–7)" help="Để trống nếu chưa rõ hoặc trao đổi linh hoạt.">
                <input
                  name="sessionsPerWeek"
                  type="number"
                  min="0"
                  max="7"
                  value={sessionsPerWeek}
                  onChange={(event) => setSessionsPerWeek(event.target.value)}
                  placeholder="Ví dụ: 3"
                />
              </Field>
              <Field label="Kinh nghiệm">
                <input name="experience" defaultValue={job?.experience} />
              </Field>
              <Field label="URL nguồn JD">
                <input
                  name="sourceUrl"
                  type="url"
                  value={sourceUrl}
                  onChange={(event) => setSourceUrl(event.target.value)}
                  placeholder="https://…"
                />
              </Field>
            </div>
            <Field label="Liên kết ứng tuyển gốc">
              <input name="applyUrl" type="url" defaultValue={job?.applyUrl ?? ""} placeholder="https://…" />
            </Field>
          </section>

          <div className="jd-side-by-side">
            <section className="card stack jd-source-pane" aria-label="Nội dung JD gốc">
              <JDImporter
                initialText={job?.jdText ?? ""}
                sourceUrl={sourceUrl}
                remaining={30 - items.length}
                onTextChange={(nextText) => {
                  setJdPreview(nextText);
                  setItems(items.map((item) => (item.sourceText ? { ...item, reviewed: false } : item)));
                }}
                onSessionsDetected={(detected) => {
                  if (detected !== null && !sessionsPerWeek) setSessionsPerWeek(String(detected));
                }}
                onAdd={(suggestions) => {
                  const exists = new Set(items.map((item) => `${item.kind}:${item.type}:${normalize(item.value)}`));
                  const added = suggestions.filter(
                    (item) => !exists.has(`${item.kind}:${item.type}:${normalize(item.value)}`),
                  );
                  setItems([...items, ...added.map((item, index) => ({ ...item, key: nextKey + index, reviewed: false }))]);
                  setNextKey(nextKey + added.length);
                  return added.length;
                }}
              />
              {sourceUrl && (
                <small>
                  Nguồn JD:{" "}
                  <a className="text-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
                    {sourceUrl}
                  </a>
                </small>
              )}
              {jdPreview.trim() && (
                <div className="jd-original-preview">
                  <strong>Bản đọc song song JD gốc</strong>
                  <pre>{jdPreview}</pre>
                </div>
              )}
            </section>

            <section className="card stack" aria-label="Điều kiện tuyển dụng cần xác nhận">
              <SectionTitle detail="So chiếu song song với JD gốc bên trái. Với lịch, nhập dạng 2 09:00-12:00 (8 là Chủ nhật). Với kinh nghiệm, nhập số tháng.">
                Các yêu cầu tuyển dụng ({items.length})
              </SectionTitle>
              {!items.length && (
                <p className="muted">Chưa có tiêu chí. Bạn có thể trích xuất từ JD gốc hoặc thêm thủ công bên dưới.</p>
              )}
              {unreviewedCount > 0 && (
                <p className="notice amber">
                  Còn {unreviewedCount} gợi ý chưa xác nhận. Bạn có thể lưu nháp; trước khi đánh giá, hãy kiểm tra và
                  xác nhận từng mục.
                </p>
              )}
              {items.map((item, index) => {
                const invalidSchedule =
                  item.type !== "UNCLEAR" && item.kind === "AVAILABILITY" && item.value.trim() && !parseSlot(item.value);
                return (
                  <fieldset className="requirement stack" key={item.key}>
                    <legend>Tiêu chí {index + 1}</legend>
                    <div className="two">
                      <Field label="Mức độ">
                        <select
                          name="category"
                          value={item.type}
                          onChange={(event) => changeItem(item.key, { type: event.target.value as Draft["type"] })}
                        >
                          {requirementTypes.map((type) => (
                            <option key={type} value={type}>{categoryLabels[type]}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Đối chiếu">
                        <select
                          name="criterion"
                          value={item.kind}
                          onChange={(event) => changeItem(item.key, { kind: event.target.value as Draft["kind"] })}
                        >
                          {criteria.map((kind) => (
                            <option key={kind} value={kind}>{criterionLabels[kind]}</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <div className="with-button">
                      <Field label="Nội dung yêu cầu">
                        <input
                          name="value"
                          value={item.value}
                          onChange={(event) => changeItem(item.key, { value: event.target.value })}
                          required
                          maxLength={160}
                        />
                      </Field>
                      <button
                        className="icon-button"
                        type="button"
                        aria-label={`Xóa tiêu chí ${index + 1}`}
                        onClick={() => setItems(items.filter(({ key }) => key !== item.key))}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                    {invalidSchedule && (
                      <small style={{ color: "#a22e24" }}>
                        Định dạng ca làm chưa hợp lệ. Hãy nhập dạng `2 09:00-12:00` (giờ kết thúc sau giờ bắt đầu) hoặc chọn mức Chưa rõ.
                      </small>
                    )}
                    <input type="hidden" name="sourceText" value={item.sourceText} />
                    <input type="hidden" name="reviewed" value={String(item.reviewed)} />
                    {item.sourceText && (
                      <>
                        <blockquote className="jd-source">
                          <span>Trích JD gốc</span>
                          {item.sourceText}
                        </blockquote>
                        <label className="jd-review">
                          <input
                            type="checkbox"
                            aria-label={`Đã kiểm tra tiêu chí ${index + 1}`}
                            checked={item.reviewed}
                            onChange={(event) =>
                              setItems(
                                items.map((row) =>
                                  row.key === item.key ? { ...row, reviewed: event.target.checked } : row,
                                ),
                              )
                            }
                          />
                          <span>Đã kiểm tra nội dung và mức độ với JD gốc</span>
                        </label>
                      </>
                    )}
                  </fieldset>
                );
              })}
              <button
                className="button secondary fit"
                type="button"
                disabled={items.length >= 30}
                onClick={() => {
                  setItems([
                    ...items,
                    { key: nextKey, kind: "SKILL", type: "UNCLEAR", value: "", sourceText: "", reviewed: false },
                  ]);
                  setNextKey(nextKey + 1);
                }}
              >
                <Plus size={16} /> Thêm tiêu chí
              </button>
              <div className="actions">
                <button className="button primary" disabled={pending} name="intent" value="confirm">
                  Xác nhận yêu cầu và xem mức độ phù hợp
                </button>
                <button className="button secondary" disabled={pending} name="intent" value="draft">
                  Lưu tin
                </button>
              </div>
              {job && (
                <a className="text-link" href={`/applications/new?job=${encodeURIComponent(job.id)}`}>
                  Đã nộp hồ sơ? Theo dõi đơn ứng tuyển →
                </a>
              )}
            </section>
          </div>
        </div>
      )}
    </ActionForm>
  );
}
