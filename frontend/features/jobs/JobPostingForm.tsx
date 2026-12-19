"use client";

import { useT } from "@/frontend/i18n/useT";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Job } from "@/backend/jobs/JobPostingQueries";
import { saveJob } from "@/backend/jobs/JobPostingActions";
import { criteria, normalize, parseSlot, requirementTypes } from "@/shared/matching/JobMatchingRules";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { jobTypes, jobLabels } from "@/shared/jobs/JobTypes";
import { categoryLabels, criterionLabels } from "./JobRequirementLabels";
import { JDImporter } from "./JobDescriptionImporter";

type Draft = Pick<Job["requirements"][number], "kind" | "type" | "value" | "sourceText" | "reviewed"> & {
  key: number;
};

export function JobForm({ job }: { job: Job | null }) {
  const t = useT();
  const [items, setItems] = useState<Draft[]>(() => (job?.requirements ?? []).map((item, key) => ({ ...item, key })));
  const [nextKey, setNextKey] = useState(items.length);
  const [jdPreview, setJdPreview] = useState(job?.jdText ?? "");
  const [sessionsPerWeek, setSessionsPerWeek] = useState(
    job?.sessionsPerWeek !== null && job?.sessionsPerWeek !== undefined ? String(job.sessionsPerWeek) : "",
  );

  const changeItem = (key: number, change: Partial<Draft>) =>
    setItems(
      items.map((item) =>
        item.key === key ? { ...item, ...change, reviewed: item.sourceText ? false : item.reviewed } : item,
      ),
    );

  return (
    <ActionForm action={saveJob.bind(null, job?.id ?? "")}>
      {(pending) => (
        <div className="jd-side-by-side">
          <div className="jd-source-pane stack">
            <section className="card stack">
              <SectionTitle>{t("Thông tin công việc & Nguồn JD")}</SectionTitle>
              <div className="two">
                <Field label={t("Tên vị trí")}>
                  <input name="title" required defaultValue={job?.title} />
                </Field>
                <Field label={t("Doanh nghiệp")}>
                  <input name="company" required defaultValue={job?.company} />
                </Field>
                <Field label={t("Chuyên ngành")}>
                  <input name="major" defaultValue={job?.major} />
                </Field>
                <Field label={t("Loại công việc")}>
                  <select name="type" defaultValue={job?.type}>
                    {jobTypes.map((type) => (
                      <option key={type} value={type}>
                        {t(jobLabels[type])}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label={t("Mô tả công việc")}>
                <textarea name="description" rows={3} defaultValue={job?.description} />
              </Field>
              <div className="two">
                <Field label={t("Lịch làm việc")}>
                  <input name="schedule" defaultValue={job?.schedule} />
                </Field>
                <Field label={t("Số buổi/tuần yêu cầu")} help={t("Số nguyên 0–7 (tùy chọn).")}>
                  <input
                    name="sessionsPerWeek"
                    type="number"
                    min="0"
                    max="7"
                    value={sessionsPerWeek}
                    onChange={(event) => setSessionsPerWeek(event.target.value)}
                  />
                </Field>
              </div>
              <div className="two">
                <Field label={t("Kinh nghiệm")}>
                  <input name="experience" defaultValue={job?.experience} />
                </Field>
                <Field label={t("URL nguồn tin tuyển dụng")} help={t("Chỉ lưu làm nguồn tham chiếu.")}>
                  <input name="sourceUrl" type="url" defaultValue={job?.sourceUrl ?? ""} placeholder="https://…" />
                </Field>
              </div>
              <div className="two">
                <Field label={t("Liên kết ứng tuyển gốc")}>
                  <input name="applyUrl" type="url" defaultValue={job?.applyUrl ?? ""} placeholder="https://…" />
                </Field>
                <Field label={t("Website công ty")}>
                  <input name="companyUrl" type="url" defaultValue={job?.companyUrl ?? ""} placeholder="https://…" />
                </Field>
              </div>

              <JDImporter
                initialText={job?.jdText ?? ""}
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

              {jdPreview.trim() && (
                <div className="jd-original-preview">
                  <strong>{t("Đối chiếu nhanh với văn bản JD gốc")}</strong>
                  <pre>{t(jdPreview)}</pre>
                </div>
              )}
            </section>
          </div>

          <section className="card stack">
            <SectionTitle detail={t("So sánh song song với JD gốc bên trái. Với lịch, nhập 2 09:00-12:00 (8 là Chủ nhật). Với kinh nghiệm, nhập số tháng. Với số buổi, nhập 1–7.")}>{t("Các yêu cầu tuyển dụng (")}{items.length})
            </SectionTitle>
            {!items.length && <p className="muted">{t("Chưa có tiêu chí. Bạn vẫn có thể lưu tin để bổ sung sau.")}</p>}
            {items.some((item) => item.sourceText && !item.reviewed) && (
              <p className="notice amber">{t("Còn ")}{items.filter((item) => item.sourceText && !item.reviewed).length}{t(" gợi ý chưa xác nhận. Bạn có thể lưu nháp; trước khi đánh giá, hãy kiểm tra và xác nhận từng mục.")}</p>
            )}
            {items.map((item, index) => {
              const invalidSchedule =
                item.kind === "AVAILABILITY" && item.type !== "UNCLEAR" && item.value.trim() && !parseSlot(item.value);
              return (
                <fieldset className="requirement stack" key={item.key}>
                  <legend>{t("Tiêu chí ")}{index + 1}</legend>
                  <div className="two">
                    <Field label={t("Mức độ")}>
                      <select
                        name="category"
                        value={item.type}
                        onChange={(event) => changeItem(item.key, { type: event.target.value as Draft["type"] })}
                      >
                        {requirementTypes.map((type) => (
                          <option key={type} value={type}>
                            {t(categoryLabels[type])}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label={t("Đối chiếu")}>
                      <select
                        name="criterion"
                        value={item.kind}
                        onChange={(event) => changeItem(item.key, { kind: event.target.value as Draft["kind"] })}
                      >
                        {criteria.map((kind) => (
                          <option key={kind} value={kind}>
                            {t(criterionLabels[kind])}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <div className="with-button">
                    <Field label={t("Nội dung yêu cầu")}>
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
                      aria-label={t(`Xóa tiêu chí ${index + 1}`)}
                      onClick={() => setItems(items.filter(({ key }) => key !== item.key))}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                  {invalidSchedule && (
                    <small style={{ color: "#a22e24" }}>{t("Định dạng ca làm chưa hợp lệ. Hãy nhập dạng `2 09:00-12:00` (giờ kết thúc sau giờ bắt đầu) hoặc chọn mức Chưa rõ.")}</small>
                  )}
                  <input type="hidden" name="sourceText" value={item.sourceText} />
                  <input type="hidden" name="reviewed" value={String(item.reviewed)} />
                  {item.sourceText && (
                    <>
                      <blockquote className="jd-source">
                        <span>{t("Trích JD gốc")}</span>
                        {item.sourceText}
                      </blockquote>
                      <label className="jd-review">
                        <input
                          type="checkbox"
                          aria-label={t(`Đã kiểm tra tiêu chí ${index + 1}`)}
                          checked={item.reviewed}
                          onChange={(event) =>
                            setItems(
                              items.map((row) =>
                                row.key === item.key ? { ...row, reviewed: event.target.checked } : row,
                              ),
                            )
                          }
                        />
                        <span>{t("Đã kiểm tra nội dung và mức độ với JD gốc")}</span>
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
              <Plus size={16} />{t(" Thêm tiêu chí")}</button>
            <div className="actions">
              <button className="button primary" disabled={pending} name="intent" value="confirm">{t("Xác nhận yêu cầu và xem mức độ phù hợp")}</button>
              <button className="button secondary" disabled={pending} name="intent" value="draft">{t("Lưu bản nháp")}</button>
            </div>
          </section>
        </div>
      )}
    </ActionForm>
  );
}
