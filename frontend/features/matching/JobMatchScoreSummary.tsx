import { useT } from "@/frontend/i18n/useT";
import { Info } from "lucide-react";
import { assessmentSummary, scorePoints, type Item } from "@/shared/matching/JobMatchingRules";

export function JobMatchScoreSummary({ percent, items, hasExternalSkills }: { percent: number | null; items: Item[]; hasExternalSkills: boolean }) {
  const t = useT();
  const { assessed, met, unknown } = assessmentSummary(items);
  const required = scorePoints(items.filter(item => item.type === "REQUIRED"));
  const preferred = scorePoints(items.filter(item => item.type === "PREFERRED"));
  const totals = [
    { label: "Đáp ứng", count: met, anchor: "assessment-MET" },
    { label: "Chưa đáp ứng", count: assessed - met, anchor: "assessment-GAP" },
    { label: "Chưa xác định", count: unknown, anchor: "assessment-UNKNOWN" },
  ];
  const gaps = items.filter((item) => item.type === "REQUIRED" && item.outcome === "GAP");

  return (
    <div className="stack">
      <section className="card score-summary">
        <div>
          <h2>{t(percent === null ? "Chưa đủ thông tin để đánh giá" : "Mức độ phù hợp tham khảo")}</h2>
          <p>
            {t(percent === null
              ? hasExternalSkills ? "Xem các kỹ năng được nhắc đến trong JD ở bên dưới." : "Cần có tiêu chí rõ ràng và thông tin hồ sơ tương ứng để tính tỷ lệ."
              : "Tỷ lệ yêu cầu bạn đáp ứng trong số các tiêu chí đánh giá được, có tính trọng số.")}
          </p>
        </div>
        {percent !== null && <strong className="score-number">{percent}%</strong>}
      </section>
      {percent !== null && <div className="non-probability-note">
        <Info size={16} aria-hidden="true" />
        <span>{t("Tỷ lệ này chỉ là ")}<strong>{t("mức độ khớp điều kiện tham khảo")}</strong>{t(" dựa trên thông tin đã khai báo,")}{" "}
          <strong>{t("không phải xác suất trúng tuyển")}</strong>.
        </span>
      </div>}
      {percent !== null && (
        <progress className="progress match-progress" aria-label={t("Mức độ phù hợp tham khảo")} value={percent} max={100} />
      )}
      {items.length > 0 && <section className="assessment-overview card stack" aria-label={t("Phạm vi kết quả đánh giá")}>
        <p>
          <strong>
            {assessed} / {items.length}{t(" tiêu chí đủ thông tin")}</strong>{" "}{t("để tính tỷ lệ theo trọng số.")}</p>
        {percent !== null && <p className="match-weight-breakdown">
          {required.possible > 0 && <span>{t(`Bắt buộc: ${required.earned} / ${required.possible} điểm`)}</span>}
          {preferred.possible > 0 && <span>{t(`Ưu tiên: ${preferred.earned} / ${preferred.possible} điểm`)}</span>}
        </p>}
        <div className="assessment-totals">
          {totals.map(({ label, count, anchor }) => (
            <div key={label}>
              <strong>{count}</strong>
              {count > 0 ? <a href={`#${anchor}`} className="text-link">{t(label)}</a> : <span>{t(label)}</span>}
            </div>
          ))}
        </div>
        {unknown > 0 && (
          <p className="assessment-reassurance">{t("Còn ")}{unknown}{t(" tiêu chí cần bổ sung hoặc xác nhận, chưa được tính vào tỷ lệ. Những điểm chưa rõ trong JD không phải kết luận về năng lực của bạn.")}</p>
        )}
      </section>}
      {gaps.length > 0 && (
        <div className="notice amber">
          <strong>{t("Yêu cầu bắt buộc cần bổ sung")}</strong>
          <p>{t(gaps.map((item) => item.value).join(" · "))}</p>
        </div>
      )}
    </div>
  );
}
