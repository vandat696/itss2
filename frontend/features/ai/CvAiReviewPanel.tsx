"use client";

import { useState } from "react";
import { Check, Info, LoaderCircle, Plus, RefreshCw, Sparkles } from "lucide-react";
import { useT } from "@/frontend/i18n/useT";
import type { CvReviewResult } from "@/shared/ai/AiTypes";

type ReviewResponse = CvReviewResult & {
  usedCvFile?: boolean;
  cvFileName?: string | null;
  error?: string;
};

export function CvAiReviewPanel({ jobId, hasProfile }: { jobId?: string; hasProfile: boolean }) {
  const t = useT();
  const [review, setReview] = useState<ReviewResponse | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [addedSkills, setAddedSkills] = useState<Record<string, boolean>>({});
  const [addingSkill, setAddingSkill] = useState<string | null>(null);
  const [skillError, setSkillError] = useState("");

  async function runReview() {
    setPending(true);
    setError("");
    setSkillError("");
    try {
      const response = await fetch("/api/ai/cv-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(jobId ? { jobId } : {}),
      });
      const data: Partial<ReviewResponse> = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Chưa thể đánh giá CV bằng AI. Vui lòng thử lại.");
        return;
      }
      setReview(data as ReviewResponse);
    } catch {
      setError("Chưa thể kết nối tới trợ lý AI. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  async function addSkillToRoadmap(skill: string, reason: string) {
    setAddingSkill(skill);
    setSkillError("");
    try {
      const response = await fetch("/api/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: skill,
          targetSkill: skill,
          type: "SKILL",
          description: reason,
        }),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) {
        setSkillError(data.error ?? "Chưa thể thêm kỹ năng vào lộ trình học.");
        return;
      }
      setAddedSkills((current) => ({ ...current, [skill]: true }));
    } catch {
      setSkillError("Chưa thể thêm kỹ năng vào lộ trình học.");
    } finally {
      setAddingSkill(null);
    }
  }

  return (
    <section className="ai-card stack" aria-label={t("Gợi ý cải thiện CV bằng AI")}>
      <div className="ai-card-header">
        <div className="aside-note">
          <span className="tile-icon ai-tile-icon">
            <Sparkles size={20} aria-hidden="true" />
          </span>
          <div>
            <h2>{t("Đánh giá CV & Gợi ý bằng AI")}</h2>
            <p className="muted">
              {t("Phân tích hồ sơ và CV gần nhất để chỉ ra điểm mạnh, mục cần viết lại và kỹ năng nên bổ sung.")}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="button primary fit"
          disabled={pending}
          onClick={() => void runReview()}
        >
          {pending ? (
            <LoaderCircle size={16} className="ai-spin" aria-hidden="true" />
          ) : review ? (
            <RefreshCw size={16} aria-hidden="true" />
          ) : (
            <Sparkles size={16} aria-hidden="true" />
          )}
          {t(pending ? "Đang phân tích…" : review ? "Đánh giá lại" : "Nhờ AI đánh giá CV")}
        </button>
      </div>

      <p className="ai-note">
        <Info size={16} aria-hidden="true" />
        <span>{t("Đây là gợi ý cải thiện hồ sơ để bạn tham khảo, không phải xác suất trúng tuyển.")}</span>
      </p>

      {!hasProfile && !review && (
        <p className="muted">{t("Hãy lưu hồ sơ hoặc tải lên CV trước khi nhờ AI đánh giá.")}</p>
      )}

      {error && (
        <p role="alert" className="notice amber">
          {t(error)}
        </p>
      )}

      {pending && !review && (
        <p className="ai-loading" role="status">
          <LoaderCircle size={16} className="ai-spin" aria-hidden="true" />
          {t("Michii AI đang đọc hồ sơ và CV của bạn…")}
        </p>
      )}

      {review && (
        <div className="stack">
          <div className="ai-score-banner">
            <div className="ai-score-value">
              <strong>{review.overallReadiness}</strong>
              <span>{t("/ 100 điểm")}</span>
            </div>
            <div className="ai-score-summary stack compact">
              <p>{review.summary}</p>
              {review.cvFileName && (
                <small className="muted">
                  {t("Đã tham chiếu CV:")} {review.cvFileName}
                </small>
              )}
            </div>
          </div>

          {review.dimensions.length > 0 && (
            <div className="ai-dimensions">
              {review.dimensions.map((dimension, index) => (
                <div className="ai-dimension" key={`${dimension.label}-${index}`}>
                  <div className="ai-dimension-top">
                    <strong>{dimension.label}</strong>
                    <span>{dimension.score}/100</span>
                  </div>
                  <div className="ai-dimension-bar" aria-hidden="true">
                    <span style={{ width: `${Math.max(0, Math.min(100, dimension.score))}%` }} />
                  </div>
                  <small className="muted">{dimension.note}</small>
                </div>
              ))}
            </div>
          )}

          {(review.strengths.length > 0 || review.improvements.length > 0) && (
            <div className="ai-list-grid">
              {review.strengths.length > 0 && (
                <div className="ai-subpanel">
                  <h3>{t("Điểm mạnh hiện tại")}</h3>
                  <ul className="ai-bullet-list">
                    {review.strengths.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {review.improvements.length > 0 && (
                <div className="ai-subpanel">
                  <h3>{t("Điểm nên cải thiện")}</h3>
                  <ul className="ai-bullet-list">
                    {review.improvements.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {review.sectionRewrites.length > 0 && (
            <div className="stack compact">
              <h3>{t("Gợi ý viết lại từng mục")}</h3>
              {review.sectionRewrites.map((rewrite, index) => (
                <div className="ai-rewrite-item" key={`${rewrite.section}-${index}`}>
                  <strong>{rewrite.section}</strong>
                  <p className="muted">{rewrite.issue}</p>
                  <p>{rewrite.suggestion}</p>
                </div>
              ))}
            </div>
          )}

          {review.recommendedSkills.length > 0 && (
            <div className="stack compact">
              <h3>{t("Kỹ năng gợi ý bổ sung")}</h3>
              {skillError && (
                <p role="alert" className="notice amber">
                  {t(skillError)}
                </p>
              )}
              {review.recommendedSkills.map((item, index) => {
                const added = Boolean(addedSkills[item.skill]);
                const busy = addingSkill === item.skill;
                return (
                  <div className="ai-skill-item" key={`${item.skill}-${index}`}>
                    <div className="ai-skill-meta">
                      <strong>{item.skill}</strong>
                      <p>{item.reason}</p>
                    </div>
                    <button
                      type="button"
                      className={added ? "button quiet fit" : "button secondary fit"}
                      disabled={added || busy}
                      onClick={() => void addSkillToRoadmap(item.skill, item.reason)}
                    >
                      {added ? (
                        <Check size={16} aria-hidden="true" />
                      ) : busy ? (
                        <LoaderCircle size={16} className="ai-spin" aria-hidden="true" />
                      ) : (
                        <Plus size={16} aria-hidden="true" />
                      )}
                      {t(added ? "Đã thêm vào lộ trình" : busy ? "Đang thêm…" : "Thêm vào lộ trình học")}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
