import { useT } from "@/frontend/i18n/useT";
import Link from "next/link";
import { Info, TrendingUp } from "lucide-react";
import type { GrowthProgressSummary } from "@/shared/career/CareerTypes";
import { dateLabel, SectionTitle } from "@/frontend/components/SharedUi";
import { PromoteSkillButton } from "./PromoteSkillButton";

export function GrowthProgressPanel({ summary }: { summary: GrowthProgressSummary }) {
  const t = useT();
  return (
    <section className="card stack" aria-label={t("Tiến bộ cá nhân so với mốc xuất phát")}>
      <div className="aside-note">
        <span className="tile-icon green">
          <TrendingUp size={19} aria-hidden="true" />
        </span>
        <div>
          <SectionTitle
            detail={
              t(summary.hasBaseline && summary.baselineDate
                ? `So sánh hồ sơ hiện tại và ${summary.growthRecordCount} bản ghi thành quả với mốc xuất phát ngày ${dateLabel(summary.baselineDate, t.locale)}.`
                : "Hãy lưu hồ sơ lần đầu để hệ thống ghi nhận mốc xuất phát và theo dõi tiến bộ của bạn.")
            }
          >{t("Tiến bộ cá nhân so với mốc xuất phát")}</SectionTitle>
        </div>
      </div>

      <div className="non-probability-note">
        <Info size={16} aria-hidden="true" />
        <span>{t("Đây là ghi nhận ")}<strong>{t("tiến bộ cá nhân qua quá trình rèn luyện")}</strong>{t(", giúp bạn nhìn thấy chặng đường đã đi — ")}<strong>{t("không đánh đồng số lượng mục tiêu hoàn thành với năng lực tuyển dụng")}</strong>.
        </span>
      </div>

      {!summary.hasBaseline ? (
        <div className="actions">
          <Link className="button primary" href="/profile">{t("Thiết lập hồ sơ để tạo mốc xuất phát")}</Link>
        </div>
      ) : (
        <>
          <div className="growth-stats-grid">
            <div className="growth-stat-box">
              <small>{t("Kỹ năng mới trong hồ sơ")}</small>
              <strong>+{summary.newlyAcquiredSkills.length}</strong>
              <small className="muted">{t("Tổng hồ sơ: ")}{summary.currentSkills.length}</small>
            </div>
            <div className="growth-stat-box">
              <small>{t("Kỹ năng đang luyện")}</small>
              <strong>{summary.practicedSkills.length}</strong>
              <small className="muted">{t("Chưa gộp tự động vào hồ sơ")}</small>
            </div>
            <div className="growth-stat-box">
              <small>{t("Cột mốc hoàn thành")}</small>
              <strong>
                {summary.milestonesCompleted}/{summary.milestonesTotal}
              </strong>
              <small className="muted">{summary.milestoneCompletionPercent}{t("% kế hoạch")}</small>
            </div>
            <div className="growth-stat-box">
              <small>{t("Bản ghi thành quả")}</small>
              <strong>{summary.growthRecordCount}</strong>
              <small className="muted">
                {t(summary.monthsDelta !== null
                  ? `Kinh nghiệm: ${summary.monthsDelta >= 0 ? `+${summary.monthsDelta}` : summary.monthsDelta} tháng`
                  : "Theo timeline ngày")}
              </small>
            </div>
          </div>

          <div className="stack compact">
            <strong>{t("Kỹ năng mới đã bổ sung vào hồ sơ so với mốc xuất phát")}</strong>
            {summary.newlyAcquiredSkills.length > 0 ? (
              <div className="tags">
                {summary.newlyAcquiredSkills.map((skill) => (
                  <span key={skill} className="tag green">
                    + {t(skill)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="muted">{t("Chưa có kỹ năng mới nào trong hồ sơ ngoài mốc ban đầu (")}{t(summary.baselineSkills.join(", ") || "trống")}).
              </p>
            )}
          </div>

          <div className="stack compact">
            <strong>{t("Điểm cần cải thiện tiếp")}</strong>
            {summary.nextImprovements.length > 0 ? (
              <ul className="compare-list">
                {summary.nextImprovements.map((item, index) => (
                  <li key={index}>{t(item)}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">{t("Bạn không còn cột mốc dang dở nào. Có thể đối chiếu thêm một JD mới để tìm bước rèn luyện tiếp theo.")}</p>
            )}
          </div>
        </>
      )}
      {summary.practicedSkills.length > 0 && (
        <div className="stack compact">
          <strong>{t("Kỹ năng đã luyện qua cột mốc & thành quả (chưa thêm vào hồ sơ đối chiếu)")}</strong>
          <div className="tags">
            {summary.practicedSkills.map((skill) =>
              summary.hasBaseline ? (
                <PromoteSkillButton key={skill} skill={skill} />
              ) : (
                <span key={skill} className="tag lavender">
                  {t(skill)}
                </span>
              ),
            )}
          </div>
          <small className="muted">{t("Bạn tự quyết định khi nào đủ tự tin để cập nhật các kỹ năng này vào")}{" "}
            <Link className="text-link" href="/profile">{t("hồ sơ năng lực")}</Link>
            .
          </small>
        </div>
      )}
    </section>
  );
}
