"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckSquare, Plus, Sparkles } from "lucide-react";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Empty, Field, SectionTitle } from "@/frontend/components/SharedUi";
import { saveSelectedGoals } from "@/backend/milestones/GoalSuggestionActions";
import { milestoneLabels } from "@/shared/milestones/MilestoneRules";
import type { GoalCandidate } from "@/shared/planb/PlanBTypes";

export type SelectableGoalCandidate = GoalCandidate & { alreadyExists: boolean };

type EditableGoal = SelectableGoalCandidate & {
  selected: boolean;
  dueDate: string;
};

export function GoalSuggestionsForm({
  jobId,
  candidates,
  emptyReason,
}: {
  jobId: string;
  candidates: SelectableGoalCandidate[];
  emptyReason: string | null;
}) {
  const [drafts, setDrafts] = useState<EditableGoal[]>(() =>
    candidates.map((candidate) => ({
      ...candidate,
      dueDate: candidate.suggestedDueDate,
      selected: !candidate.alreadyExists,
    })),
  );

  const selectedGoals = drafts.filter((item) => item.selected && !item.alreadyExists);

  function updateDraft(key: string, patch: Partial<EditableGoal>) {
    setDrafts((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  return (
    <div className="stack">
      <div className="notice amber" role="status">
        <strong>Lưu ý khi lưu mục tiêu:</strong> Hệ thống tự động ngăn lưu trùng với các mục tiêu đang có và{" "}
        <strong>không tự động đánh dấu hoàn thành</strong>. Sau khi thực hiện xong, bạn sẽ tự ghi nhận thành quả vào
        Timeline.
      </div>

      {drafts.length === 0 ? (
        <Empty title="Chưa có gợi ý cột mốc tự động">
          <p>{emptyReason ?? "Hiện chưa phát hiện kỹ năng thiếu cho vị trí này."}</p>
          <Link className="button primary fit" href={`/milestones/new?from=match&job=${encodeURIComponent(jobId)}`}>
            <Plus size={16} /> Tự tạo mục tiêu thủ công
          </Link>
        </Empty>
      ) : (
        <ActionForm action={saveSelectedGoals.bind(null, jobId)}>
          {(pending) => (
            <div className="stack">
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
                <SectionTitle detail="Tick chọn các cột mốc phù hợp và điều chỉnh hạn hoàn thành, tiêu chí đo lường trước khi lưu.">
                  Danh sách mục tiêu gợi ý ({drafts.length})
                </SectionTitle>
                <span className="tag lavender">Đã chọn: {selectedGoals.length}</span>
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
                      <strong>{milestoneLabels[goal.type]}</strong>
                    </label>
                    <div className="tags">
                      {goal.targetSkill && <span className="tag">{goal.targetSkill}</span>}
                      {goal.alreadyExists ? (
                        <span className="tag green">Đã có trong hành trình</span>
                      ) : (
                        <span className="tag neutral">Trạng thái khi lưu: Đang mở</span>
                      )}
                    </div>
                  </div>

                  <p className="muted">
                    <Sparkles size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
                    <strong>Lý do gợi ý:</strong> {goal.rationale}
                  </p>

                  <div className="two">
                    <Field label="Tên cột mốc">
                      <input
                        value={goal.title}
                        disabled={goal.alreadyExists}
                        maxLength={160}
                        onChange={(event) => updateDraft(goal.key, { title: event.target.value })}
                      />
                    </Field>
                    <Field label="Hạn hoàn thành">
                      <input
                        type="date"
                        min="1900-01-01"
                        max="9999-12-31"
                        value={goal.dueDate}
                        disabled={goal.alreadyExists}
                        onChange={(event) => updateDraft(goal.key, { dueDate: event.target.value })}
                      />
                    </Field>
                  </div>

                  <Field
                    label="Tiêu chí hoàn thành đo lường được"
                    help="Bạn có thể chỉnh sửa tiêu chí sao cho cụ thể và khả thi với lịch học hiện tại."
                  >
                    <textarea
                      rows={2}
                      value={goal.completionCriteria}
                      disabled={goal.alreadyExists}
                      onChange={(event) => updateDraft(goal.key, { completionCriteria: event.target.value })}
                    />
                  </Field>
                </article>
              ))}

              <div className="actions">
                <button
                  className="button primary"
                  disabled={pending || selectedGoals.length === 0}
                  type="submit"
                >
                  <CheckSquare size={16} />
                  {pending
                    ? "Đang lưu các mục tiêu…"
                    : `Lưu ${selectedGoals.length} mục tiêu đã chọn`}
                </button>
                <Link
                  className="button secondary"
                  href={`/milestones/new?from=match&job=${encodeURIComponent(jobId)}`}
                >
                  <Plus size={16} /> Tự tạo mục tiêu thủ công
                </Link>
                <Link className="button quiet" href={`/jobs/${encodeURIComponent(jobId)}/match`}>
                  Quay lại kết quả đối chiếu
                </Link>
              </div>
            </div>
          )}
        </ActionForm>
      )}
    </div>
  );
}
