"use client";

import { useState } from "react";
import { Info, LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import { useT } from "@/frontend/i18n/useT";
import type { JobAdviceResult } from "@/shared/ai/AiTypes";

export function JobAiAdvicePanel({
  jobId,
  assessmentId,
}: {
  jobId: string;
  assessmentId?: string;
}) {
  const t = useT();
  const [advice, setAdvice] = useState<JobAdviceResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function runAdvice() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/ai/job-advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, assessmentId }),
      });
      const data: Partial<JobAdviceResult> & { error?: string } = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Chưa thể tạo lời khuyên từ AI. Vui lòng thử lại.");
        return;
      }
      setAdvice(data as JobAdviceResult);
    } catch {
      setError("Chưa thể kết nối tới trợ lý AI. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="ai-card stack" style={{ marginTop: "20px" }} aria-label={t("Tư vấn AI cho vị trí này")}>
      <div className="ai-card-header">
        <div className="aside-note">
          <span className="tile-icon ai-tile-icon">
            <Sparkles size={20} aria-hidden="true" />
          </span>
          <div>
            <h2>{t("Tư vấn AI cho vị trí này")}</h2>
            <p className="muted">
              {t("Gợi ý kế hoạch lấp khoảng trống, cách chỉnh CV theo JD và câu hỏi luyện phỏng vấn.")}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="button primary fit"
          disabled={pending}
          onClick={() => void runAdvice()}
        >
          {pending ? (
            <LoaderCircle size={16} className="ai-spin" aria-hidden="true" />
          ) : advice ? (
            <RefreshCw size={16} aria-hidden="true" />
          ) : (
            <Sparkles size={16} aria-hidden="true" />
          )}
          {t(pending ? "Đang phân tích…" : advice ? "Phân tích lại" : "Nhờ AI tư vấn")}
        </button>
      </div>

      <p className="ai-note">
        <Info size={16} aria-hidden="true" />
        <span>{t("Gợi ý do AI tạo nhằm hỗ trợ bạn chuẩn bị tốt hơn, không phải xác suất trúng tuyển.")}</span>
      </p>

      {error && (
        <p role="alert" className="notice amber">
          {t(error)}
        </p>
      )}

      {pending && !advice && (
        <p className="ai-loading" role="status">
          <LoaderCircle size={16} className="ai-spin" aria-hidden="true" />
          {t("Michii AI đang phân tích JD và hồ sơ của bạn…")}
        </p>
      )}

      {advice && (
        <div className="stack">
          <div className="ai-score-banner">
            <p className="ai-score-summary">{advice.summary}</p>
          </div>

          {advice.gapActions.length > 0 && (
            <div className="stack compact">
              <h3>{t("Hành động lấp khoảng trống")}</h3>
              {advice.gapActions.map((item, index) => (
                <div className="ai-gap-item" key={`${item.gap}-${index}`}>
                  <div className="ai-gap-header">
                    <strong>{item.gap}</strong>
                    <span className="tag amber">{item.timeframe}</span>
                  </div>
                  <p>{item.action}</p>
                </div>
              ))}
            </div>
          )}

          {advice.cvTailoringTips.length > 0 && (
            <div className="ai-subpanel">
              <h3>{t("Mẹo chỉnh CV theo JD")}</h3>
              <ul className="ai-bullet-list">
                {advice.cvTailoringTips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {advice.interviewQuestions.length > 0 && (
            <div className="stack compact">
              <h3>{t("Câu hỏi luyện phỏng vấn")}</h3>
              {advice.interviewQuestions.map((item, index) => (
                <details className="ai-question-item" key={index}>
                  <summary>{item.question}</summary>
                  <p>{item.hint}</p>
                </details>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
