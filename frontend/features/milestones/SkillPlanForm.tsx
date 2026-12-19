"use client";

import { startTransition, useActionState, useState } from "react";
import { startSkillPlan } from "@/backend/milestones/MilestoneActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field } from "@/frontend/components/SharedUi";
import { useT } from "@/frontend/i18n/useT";
import type { ActionState } from "@/shared/FormValidation";

export function SkillPlanForm({ quickSkills = [] }: { quickSkills?: string[] }) {
  const t = useT();
  const [skill, setSkill] = useState("");
  return (
    <ActionForm action={startSkillPlan}>
      {(pending) => (
        <>
          {quickSkills.length > 0 && (
            <div className="stack compact">
              <small className="muted">{t("Gợi ý chọn nhanh theo chuyên ngành:")}</small>
              <div className="skill-quick-picks" role="group" aria-label={t("Kỹ năng gợi ý chọn nhanh")}>
                {quickSkills.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="skill-pick-chip"
                    aria-pressed={skill.trim().toLowerCase() === item.toLowerCase()}
                    onClick={() => setSkill(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="two">
            <Field label={t("Kỹ năng muốn học")}>
              <input
                name="skill"
                required
                maxLength={160}
                value={skill}
                onChange={(event) => setSkill(event.target.value)}
              />
            </Field>
            <Field label={t("Ngày dự kiến hoàn thành")}>
              <input name="dueDate" type="date" min="1900-01-01" max="9999-12-31" />
            </Field>
          </div>
          <button className="button primary fit" disabled={pending}>
            {t(pending ? "Đang lưu…" : "Bắt đầu học")}
          </button>
        </>
      )}
    </ActionForm>
  );
}

export function QuickStartSkillButton({ skill, jobId }: { skill: string; jobId: string }) {
  const t = useT();
  const [state, submit, pending] = useActionState<ActionState, FormData>(startSkillPlan, {});
  return (
    <span className="skill-chip-action">
      <span>{skill}</span>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const data = new FormData(event.currentTarget);
          startTransition(() => submit(data));
        }}
      >
        <input type="hidden" name="skill" value={skill} />
        <input type="hidden" name="jobId" value={jobId} />
        <button className="skill-chip-button" type="submit" disabled={pending}>
          {t(pending ? "Đang thêm…" : "Bắt đầu học")}
        </button>
      </form>
      {state.error && (
        <span className="inline-action-error" role="alert">
          {t(state.error)}
        </span>
      )}
    </span>
  );
}
