import { ArrowUpRight, CalendarDays } from "lucide-react";
import type { Journey } from "@/backend/journey/JourneyQueries";
import { Empty, SectionTitle } from "@/frontend/components/SharedUi";
import { dueDateLabel } from "@/shared/milestones/MilestoneRules";

export type TimelineRecord = {
  id: string;
  title: string;
  knowledge: string;
  skillsGained: string[];
  experienceGained: string;
  evidenceUrl: string | null;
  achievedOn: string;
  job: { id: string; title: string; company: string } | null;
  milestone: { id: string; title: string; completionCriteria: string } | null;
};

export function GrowthTimeline({ records }: { records: Journey["growthRecords"] | TimelineRecord[] }) {
  return (
    <section className="card stack" id="growth-timeline" aria-label="Timeline thành quả phát triển">
      <div className="aside-note">
        <span className="tile-icon blue"><CalendarDays size={19} /></span>
        <div>
          <SectionTitle detail="Các bản ghi thành quả được sắp xếp theo ngày thực hiện mới nhất trước, hiển thị rõ mục tiêu, tiêu chí và minh chứng.">
            Timeline phát triển ({records.length})
          </SectionTitle>
        </div>
      </div>

      {records.length === 0 ? (
        <Empty title="Chưa có bản ghi thành quả nào">
          <p>
            Sau khi hoàn thành một cột mốc nhỏ, hãy ghi lại kiến thức, kỹ năng, kinh nghiệm và minh chứng ở biểu mẫu
            ngay trên để xây dựng Timeline phát triển của bạn.
          </p>
        </Empty>
      ) : (
        <ol className="timeline growth-timeline-list">
          {records.map((record) => (
            <li key={record.id} className="growth-timeline-item">
              <div className="growth-timeline-card stack compact">
                <div className="section-heading-row">
                  <time dateTime={record.achievedOn}>Ngày thực hiện: {dueDateLabel(record.achievedOn)}</time>
                  {record.job && (
                    <span className="tag lavender">
                      Vị trí: {record.job.title} · {record.job.company}
                    </span>
                  )}
                </div>
                <strong>{record.title}</strong>
                {record.milestone && (
                  <small>
                    Cột mốc liên quan: <strong>{record.milestone.title}</strong>
                    {record.milestone.completionCriteria ? ` · Tiêu chí: ${record.milestone.completionCriteria}` : ""}
                  </small>
                )}
                <p><strong>Kiến thức:</strong> {record.knowledge}</p>
                {record.experienceGained && (
                  <p><strong>Kinh nghiệm:</strong> {record.experienceGained}</p>
                )}
                {record.skillsGained.length > 0 && (
                  <div className="tags" aria-label="Kỹ năng đạt được">
                    {record.skillsGained.map((skill) => (
                      <span key={skill} className="tag green">{skill}</span>
                    ))}
                  </div>
                )}
                <div className="growth-evidence-row">
                  {record.evidenceUrl ? (
                    <a
                      className="text-link actions fit"
                      href={record.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Minh chứng thực tế <ArrowUpRight size={14} />
                    </a>
                  ) : (
                    <small>Chưa đính kèm URL minh chứng</small>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
