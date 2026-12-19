import { useT } from "@/frontend/i18n/useT";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import type { GrowthRecordData } from "@/shared/career/CareerTypes";
import { Empty, SectionTitle } from "@/frontend/components/SharedUi";
import { dueDateLabel } from "@/shared/milestones/MilestoneRules";

export function GrowthTimeline({ records }: { records: GrowthRecordData[] }) {
  const t = useT();
  return (
    <section className="card stack" id="growth-timeline" aria-label={t("Timeline thành quả phát triển")}>
      <div className="aside-note">
        <span className="tile-icon blue">
          <CalendarDays size={19} aria-hidden="true" />
        </span>
        <div>
          <SectionTitle detail={t("Các bản ghi thành quả được sắp xếp theo ngày thực hiện mới nhất trước, hiển thị rõ mục tiêu, tiêu chí, kiến thức và minh chứng.")}>{t(`Timeline phát triển (${records.length})`)}
          </SectionTitle>
        </div>
      </div>

      {records.length === 0 ? (
        <Empty title={t("Chưa có bản ghi thành quả nào")}>
          <p>{t("Ghi nhận thành quả đầu tiên ở biểu mẫu phía trên hoặc hoàn thành một cột mốc để xây dựng timeline.")}</p>
        </Empty>
      ) : (
        <ol className="stack compact">
          {records.map((record) => (
            <li key={record.id} id={`growth-${record.id}`} className="growth-timeline-card stack compact">
              <div className="section-heading-row">
                <strong>{record.title}</strong>
                <span className="tag neutral">{dueDateLabel(record.achievedOn, t.locale)}</span>
              </div>
              {record.job && (
                <small className="muted">{t("Vị trí mục tiêu: ")}{record.job.title} · {record.job.company}
                </small>
              )}
              {record.milestone && (
                <small className="muted">{t("Cột mốc: ")}{record.milestone.title}
                  {t(record.milestone.successCriteria ? ` — Tiêu chí: ${record.milestone.successCriteria}` : "")}
                </small>
              )}
              <p>{record.knowledge}</p>
              {record.skillsGained.length > 0 && (
                <div className="tags">
                  {record.skillsGained.map((skill) => (
                    <span key={skill} className="tag green">
                      {t(skill)}
                    </span>
                  ))}
                </div>
              )}
              {record.experienceGained && (
                <p className="muted">
                  <strong>{t("Kinh nghiệm:")}</strong> {record.experienceGained}
                </p>
              )}
              {record.projectsGained && (
                <p className="muted">
                  <strong>{t("Sản phẩm / Dự án:")}</strong> {record.projectsGained}
                </p>
              )}
              {record.evidenceUrl && (
                <div className="actions growth-evidence-row">
                  <a
                    className="text-link actions fit"
                    href={record.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >{t("Minh chứng thực tế ")}<ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
