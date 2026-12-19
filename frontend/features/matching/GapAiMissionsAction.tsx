"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle, Sparkles } from "lucide-react";
import { useT } from "@/frontend/i18n/useT";
import type { GapMissionsApiResponse } from "@/shared/ai/AiTypes";
import { milestoneLabels } from "@/shared/milestones/MilestoneRules";

type Props = {
  jobId: string;
  assessmentId: string;
  gapCount: number;
};

export function GapAiMissionsAction({ jobId, assessmentId, gapCount }: Props) {
  const t = useT();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<GapMissionsApiResponse | null>(null);

  async function handleGenerate() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/ai/gap-missions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, assessmentId }),
      });
      const data: Partial<GapMissionsApiResponse> & { error?: string } = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Chưa thể nhờ AI tạo nhiệm vụ. Vui lòng thử lại.");
        return;
      }
      setResult(data as GapMissionsApiResponse);
    } catch {
      setError("Chưa thể kết nối tới trợ lý AI. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="gap-ai-panel">
      <div className="gap-ai-footer">
        <button
          type="button"
          className="button primary gap-ai-trigger"
          disabled={pending}
          onClick={() => void handleGenerate()}
        >
          {pending ? (
            <LoaderCircle size={16} className="ai-spin" aria-hidden="true" />
          ) : (
            <Sparkles size={16} aria-hidden="true" />
          )}
          {t(
            pending
              ? "AI đang review & tạo nhiệm vụ…"
              : result
                ? "Review lại với AI"
                : `AI review ${gapCount} yêu cầu & tạo nhiệm vụ`,
          )}
        </button>
        {result && (
          <Link className="text-link" href="/journeys#learning-latest">
            {t("Xem nhiệm vụ trong hành trình")} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      {error && (
        <p role="alert" className="notice amber">
          {t(error)}
        </p>
      )}

      {result && (
        <div className="stack compact" role="status">
          <p className="gap-ai-summary">{result.summary}</p>
          {result.created.length > 0 ? (
            <>
              <p className="notice green">
                <CheckCircle2 size={15} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: "6px" }} />
                {t(`Đã tự động tạo ${result.created.length} nhiệm vụ vào hành trình của bạn.`)}
                {result.skippedCount > 0 ? ` ${t(`(Bỏ qua ${result.skippedCount} nhiệm vụ đã tồn tại.)`)}` : ""}
              </p>
              <ul className="gap-ai-list">
                {result.created.map((mission) => (
                  <li className="gap-ai-item" key={mission.id}>
                    <div className="gap-ai-item-top">
                      <strong>{mission.title}</strong>
                      <span className="tag lavender">{t(milestoneLabels[mission.type])}</span>
                    </div>
                    <p>{mission.rationale}</p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="notice amber">
              {t("Các nhiệm vụ tương ứng đã có sẵn trong hành trình của bạn.")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
