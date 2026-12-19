import { useT } from "@/frontend/i18n/useT";
import { assessmentSummary, type Item } from "@/shared/matching/JobMatchingRules";

type Props = {
  percent: number | null;
  items: Item[];
  title: string;
  company: string;
};

export function JobMatchScoreSummary({ percent, items, title, company }: Props) {
  const t = useT();
  const { assessed, met, unknown } = assessmentSummary(items);

  return (
    <section className="card fit-summary" aria-label={t("Phạm vi kết quả đánh giá")}>
      <div className="fit-meter">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="53" />
          {percent !== null && percent > 0 && (
            <circle cx="60" cy="60" r="53" pathLength="100" strokeDasharray={`${percent} 100`} />
          )}
        </svg>
        <strong>{percent === null ? "—" : `${percent}%`}</strong>
        <span>{t(percent === null ? "Chưa xác định" : "Phù hợp")}</span>
      </div>
      <div>
        <h1>{title}</h1>
        <p className="muted">{company}</p>
        <p className="fit-result">
          {percent === null
            ? t("Chưa đủ thông tin để đánh giá")
            : t(`Đáp ứng ${met} trong ${assessed} yêu cầu đã đánh giá`)}
        </p>
        {unknown > 0 && <a href="#assessment-UNKNOWN" className="text-link">
          {t(`Còn ${unknown} tiêu chí cần bổ sung hoặc xác nhận`)}
        </a>}
      </div>
    </section>
  );
}
