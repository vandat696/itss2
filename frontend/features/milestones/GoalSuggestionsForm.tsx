"use client";

import { useT } from "@/frontend/i18n/useT";
import { useState } from "react";
import Link from "next/link";
import { CheckSquare, Sparkles } from "lucide-react";
import { saveSelectedGoals } from "@/backend/milestones/GoalSuggestionActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Empty, Field, SectionTitle } from "@/frontend/components/SharedUi";
import { milestoneLabels } from "@/shared/milestones/MilestoneRules";
import type { GoalCandidate } from "@/shared/career/CareerTypes";

type SelectableGoal = GoalCandidate & {
  alreadyExists: boolean;
};

type EditableGoal = SelectableGoal & {
  selected: boolean;
  dueDate: string;
};

export function CriterionTask({ goal, assessmentId, criterionId, alreadyExists }: {
  goal: GoalCandidate;
  assessmentId: string;
  criterionId: string;
  alreadyExists: boolean;
}) {
  const t = useT();
  return (
    <section className="card stack">
      <h2>{t(goal.title)}</h2>
      <p>{t(goal.completionCriteria)}</p>
      {alreadyExists ? (
        <div className="actions">
          <span>{t("Đã có trong hành trình")}</span>
          <Link className="button primary" href="/journeys">{t("Xem hành trình")}</Link>
        </div>
      ) : (
        <ActionForm action={saveSelectedGoals.bind(null, goal.jobId)}>
          {(pending) => <>
            <input type="hidden" name="assessment" value={assessmentId} />
            <input type="hidden" name="criterion" value={criterionId} />
            <Field label={t("Ngày dự kiến hoàn thành")}>
              <input type="date" name="dueDate" defaultValue={goal.suggestedDueDate} />
            </Field>
            <button className="button primary" disabled={pending} type="submit">
              <CheckSquare size={17} />{t("Nhận nhiệm vụ")}
            </button>
          </>}
        </ActionForm>
      )}
    </section>
  );
}

export function GoalSuggestionsForm({
  jobId, assessmentId, matchHref,
  candidates,
  emptyReason,
}: {
  jobId: string;
  assessmentId?: string;
  matchHref: string;
  candidates: SelectableGoal[];
  emptyReason: string | null;
}) {
  const t = useT();
  const [drafts, setDrafts] = useState<EditableGoal[]>(() =>
    candidates.map((item) => ({
      ...item,
      selected: false,
      dueDate: item.suggestedDueDate,
    })),
  );

  const selectedGoals = drafts.filter((goal) => goal.selected && !goal.alreadyExists);

  function updateDraft(key: string, patch: Partial<EditableGoal>) {
    setDrafts((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  return (
    <div className="stack">
      {drafts.length === 0 ? (
        <section className="card stack">
          <Empty title={t("Chưa có mục tiêu gợi ý tự động")}>
            <p>{t(emptyReason ?? "Chưa xác định được kỹ năng cần học.")}</p>
            <Link className="text-link" href={matchHref}>{t("Về kết quả đối chiếu")}</Link>
          </Empty>
        </section>
      ) : (
        <ActionForm action={saveSelectedGoals.bind(null, jobId)}>
          {(pending) => (
            <div className="stack">
              <input type="hidden" name="assessment" value={assessmentId ?? ""} />
              <input
                type="hidden"
                name="selectedGoals"
                value={JSON.stringify(
                  selectedGoals.map((goal) => ({
                    title: goal.title,
                    type: goal.type,
                    dueDate: goal.dueDate,
                    completionCriteria: goal.completionCriteria,
                    rationale: goal.rationale,
                    description: goal.description,
                    targetSkill: goal.targetSkill,
                  })),
                )}
              />

              <div className="section-heading-row">
                <SectionTitle detail={t("Bài học đang thực hiện xuất hiện trên nhánh nét đứt của cây kinh nghiệm.")}>{t("Bài học gợi ý (")}{drafts.length})
                </SectionTitle>
                <span className="tag lavender">{t("Đã chọn: ")}{selectedGoals.length}</span>
              </div>

              {drafts.map((goal) => (
                <article
                  key={goal.key}
                  className={`card stack compact goal-candidate-card ${goal.alreadyExists ? "goal-exists" : ""}`}
                >
                  <div className="section-heading-row">
                    <label className="goal-select-toggle">
                      <input
                        type="checkbox"
                        checked={goal.selected}
                        disabled={goal.alreadyExists}
                        onChange={(event) => updateDraft(goal.key, { selected: event.target.checked })}
                      />
                      <strong>{goal.title}</strong>
                    </label>
                    <div className="tags">
                      {goal.targetSkill && <span className="tag">{t(goal.targetSkill)}</span>}
                      {goal.alreadyExists ? (
                        <span className="tag green">{t("Đã có trong hành trình")}</span>
                      ) : (
                        <span className="tag neutral">{t(milestoneLabels[goal.type])}</span>
                      )}
                    </div>
                  </div>

                  <p className="muted">
                    <Sparkles size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
                    <strong>{t("Lý do gợi ý:")}</strong> {t(goal.rationale)}
                  </p>

                  <p><strong>{t("Bài thực hành")}</strong> · {t(goal.completionCriteria)}</p>
                  {!goal.alreadyExists && <Field label={t("Ngày dự kiến hoàn thành")}>
                    <input type="date" min="1900-01-01" max="9999-12-31" value={goal.dueDate}
                      onChange={(event) => updateDraft(goal.key, { dueDate: event.target.value })} />
                  </Field>}
                  <details className="disclosure"><summary>{t("Điều chỉnh bài học")}</summary>
                    <Field label={t("Tên bài học")}>
                      <input
                        value={goal.title}
                        disabled={goal.alreadyExists}
                        maxLength={160}
                        onChange={(event) => updateDraft(goal.key, { title: event.target.value })}
                      />
                    </Field>
                    <Field
                      label={t("Tiêu chí hoàn thành đo lường được")}
                      help={t("Bạn có thể chỉnh sửa tiêu chí sao cho cụ thể và khả thi với lịch học hiện tại.")}
                    >
                      <textarea
                        rows={2}
                        value={goal.completionCriteria}
                        disabled={goal.alreadyExists}
                        onChange={(event) => updateDraft(goal.key, { completionCriteria: event.target.value })}
                      />
                    </Field>
                  </details>
                </article>
              ))}

              <div className="actions">
                <button className="button primary" disabled={pending || selectedGoals.length === 0} type="submit">
                  <CheckSquare size={16} />
                  {t(pending ? "Đang lưu các mục tiêu…" : `Nhận ${selectedGoals.length} bài học`)}
                </button>
                <Link className="button quiet" href={matchHref}>{t("Bỏ qua và về kết quả")}</Link>
              </div>
            </div>
          )}
        </ActionForm>
      )}
    </div>
  );
}
