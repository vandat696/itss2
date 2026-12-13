import Link from "next/link";
import { Info, TrendingUp } from "lucide-react";
import type { GrowthProgressSummary } from "@/shared/planb/PlanBTypes";
import { dateLabel, SectionTitle } from "@/frontend/components/SharedUi";

export function GrowthProgressPanel({ summary }: { summary: GrowthProgressSummary }) {
  return (
    <section className="card stack" aria-label="Tiến bộ cá nhân so với mốc xuất phát">
      <div className="aside-note">
        <span className="tile-icon green"><TrendingUp size={19} /></span>
        <div>
          <SectionTitle
            detail={
              summary.hasBaseline && summary.baselineDate
                ? `So sánh hồ sơ hiện tại và ${summary.growthRecordCount} bản ghi thành quả với mốc xuất phát ngày ${dateLabel(summary.baselineDate)}.`
                : "Hãy lưu hồ sơ lần đầu để hệ thống ghi nhận mốc xuất phát và theo dõi tiến bộ của bạn."
            }
          >
            Tiến bộ cá nhân so với mốc xuất phát
          </SectionTitle>
        </div>
      </div>

      <div className="non-probability-note">
        <Info size={16} aria-hidden="true" />
        <span>
          Đây là ghi nhận <strong>tiến bộ cá nhân qua quá trình rèn luyện</strong>, giúp bạn nhìn thấy chặng đường đã đi —{" "}
          <strong>không đánh đồng số lượng mục tiêu hoàn thành với năng lực tuyển dụng</strong>.
        </span>
      </div>

      {!summary.hasBaseline ? (
        <div className="actions">
          <Link className="button primary" href="/profile">Thiết lập hồ sơ để tạo mốc xuất phát</Link>
        </div>
      ) : (
        <>
          <div className="growth-stats-grid">
            <div className="growth-stat-box">
              <small>Tiến độ cột mốc</small>
              <strong>
                {summary.milestonesCompleted}/{summary.milestonesTotal} ({summary.milestoneCompletionPercent}%)
              </strong>
            </div>
            <div className="growth-stat-box">
              <small>Kỹ năng mới (đã chuẩn hóa)</small>
              <strong>+{summary.newlyAcquiredSkills.length}</strong>
            </div>
            <div className="growth-stat-box">
              <small>Thành quả trên Timeline</small>
              <strong>{summary.growthRecordCount}</strong>
            </div>
            <div className="growth-stat-box">
              <small>Thay đổi kinh nghiệm</small>
              <strong>
                {summary.monthsDelta !== null
                  ? summary.monthsDelta > 0
                    ? `+${summary.monthsDelta} tháng`
                    : `${summary.monthsDelta} tháng`
                  : "Chưa so sánh"}
              </strong>
            </div>
          </div>

          <div className="stack compact">
            <strong>Kỹ năng mới đạt được so với mốc xuất phát</strong>
            {summary.newlyAcquiredSkills.length > 0 ? (
              <div className="tags">
                {summary.newlyAcquiredSkills.map((skill) => (
                  <span key={skill} className="tag green">+ {skill}</span>
                ))}
              </div>
            ) : (
              <p className="muted">
                Chưa có kỹ năng mới nào ngoài mốc ban đầu ({summary.baselineSkills.join(", ") || "trống"}). Hoàn thành cột mốc và ghi nhận thành quả để cập nhật.
              </p>
            )}
          </div>

          <div className="stack compact">
            <strong>Điểm cần cải thiện tiếp</strong>
            {summary.nextImprovements.length > 0 ? (
              <ul className="compare-list">
                {summary.nextImprovements.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">
                Bạn không còn cột mốc dang dở nào. Có thể đối chiếu thêm một JD mới để tìm bước rèn luyện tiếp theo.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
