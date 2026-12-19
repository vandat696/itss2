"use client";

import { useState, useTransition } from "react";
import { promotePracticedSkill } from "@/backend/journey/GrowthRecordActions";
import { useT } from "@/frontend/i18n/useT";

export function PromoteSkillButton({ skill }: { skill: string }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="promote-skill-chip">
      <span>{t(skill)}</span>
      <button
        type="button"
        className="promote-skill-button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await promotePracticedSkill(skill);
            if (result.error) setError(result.error);
          });
        }}
      >
        {t(pending ? "Đang thêm…" : "+ Thêm vào hồ sơ")}
      </button>
      {error && (
        <span className="inline-action-error" role="alert">
          {t(error)}
        </span>
      )}
    </span>
  );
}
