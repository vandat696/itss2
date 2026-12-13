import { ArrowUpRight, CalendarDays } from "lucide-react";
import type { Journey } from "@/backend/journey/JourneyQueries";
import { Empty, SectionTitle } from "@/frontend/components/SharedUi";
import { dueDateLabel } from "@/shared/milestones/MilestoneRules";

export function GrowthTimeline({ records }: { records: Journey["growthRecords"] }) {
  return (
    <section className="card stack" id="growth-timeline" aria-label="Timeline thành quả phát triển">
      <div className="aside-note">
        <span className="tile-icon blue"><CalendarDays size={19} /></span>
        <div>
          <SectionTitle detail="Các bản ghi thành quả được sắp xếp theo ngày thực hiện mới nhất trước.">
            Timeline phát triển ({records.length})
          </SectionTitle>
        </div>
      </div>

      {records.length === 0 ? (
        <Empty title="Chưa có bản ghi thành quả nào">
          <p>Sau khi hoàn thành một cột mốc nhỏ, hãy ghi lại kiến thức, kỹ năng và minh chứng ở biểu mẫu ngay trên để xây dựng Timeline phát triển của bạn.</p>
        </Empty>
      ) : (
        <ol className="timeline growth-timeline-list">
          {records.map((record) => (
            <li key={record.id} className="growth-timeline-item">
              <time dateTime={record.achievedOn}>Ngày thực hiện: {dueDateLabel(record.achievedOn)}</time>
              <div className="stack compact">
                <div className="section-heading-row">
                  <strong>{record.title}</strong>
                  {record.job && (
                    <span className="tag lavender">
                      Mục tiêu: {record.job.title}
                    </span>
                  )}
                </div>
                {record.milestone && (
                  <small>Gắn cột mốc: {record.milestone.title}</small>
                )}
                <p><strong>Kiến thức:</strong> {record.knowledge}</p>
                {record.experienceGained && (
                  <p><strong>Kinh nghiệm:</strong> {record.experienceGained}</p>
                )}
                {record.skillsGained.length > 0 && (
                  <div className="tags">
                    {record.skillsGained.map((skill) => (
                      <span key={skill} className="tag green">{skill}</span>
                    ))}
                  </div>
                )}
                {record.evidenceUrl && (
                  <a
                    className="text-link actions fit"
                    href={record.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Xem minh chứng <ArrowUpRight size={14} />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
