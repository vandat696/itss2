"use client";

import { startSkillPlan } from "@/backend/milestones/MilestoneActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field } from "@/frontend/components/SharedUi";
import { useT } from "@/frontend/i18n/useT";

export function SkillPlanForm() {
  const t = useT();
  return <ActionForm action={startSkillPlan}>{pending => <>
    <div className="two">
      <Field label={t("Kỹ năng muốn học")}><input name="skill" required maxLength={160} /></Field>
      <Field label={t("Ngày dự kiến hoàn thành")}>
        <input name="dueDate" type="date" min="1900-01-01" max="9999-12-31" />
      </Field>
    </div>
    <button className="button primary fit" disabled={pending}>{t(pending ? "Đang lưu…" : "Bắt đầu học")}</button>
  </>}</ActionForm>;
}
