import { useT } from "@/frontend/i18n/useT";
import { Info } from "lucide-react";
import { assessmentSummary, type Item } from "@/shared/matching/JobMatchingRules";

export function JobMatchScoreSummary({ percent, items }: { percent: number | null; items: Item[] }) {
  const t = useT();
  const { assessed, met, unknown } = assessmentSummary(items);
  const totals = [
    { label: "Điểm mạnh", count: met },
    { label: "Có thể cải thiện", count: assessed - met },
    { label: "Cần hỏi thêm", count: unknown },
  ];
  const gaps = items.filter((item) => item.type === "REQUIRED" && item.outcome === "GAP");

  return (
    <div className="stack">
      <section className="card score-summary">
        <div>
          <h2>{t(percent === null ? "Chưa đủ thông tin để đánh giá" : "Mức độ phù hợp tham khảo")}</h2>
          <p>
            {t(percent === null
              ? "Kiểm tra các yêu cầu bên dưới hoặc bổ sung thông tin hồ sơ (không bị ép về 0%)."
              : "Tỷ lệ yêu cầu bạn đáp ứng trong số các tiêu chí đánh giá được, có tính trọng số.")}
          </p>
        </div>
        {percent !== null && <strong className="score-number">{percent}%</strong>}
      </section>
      <div className="non-probability-note">
        <Info size={16} aria-hidden="true" />
        <span>{t("Tỷ lệ này chỉ là ")}<strong>{t("mức độ khớp điều kiện tham khảo")}</strong>{t(" dựa trên thông tin đã khai báo,")}{" "}
          <strong>{t("không phải xác suất trúng tuyển")}</strong>.
        </span>
      </div>
      {percent !== null && (
        <progress className="progress match-progress" aria-label={t("Mức độ phù hợp tham khảo")} value={percent} max={100} />
      )}
      <section className="assessment-overview card stack" aria-label={t("Phạm vi kết quả đánh giá")}>
        <p>
          <strong>
            {assessed} / {items.length}{t(" tiêu chí đủ thông tin")}</strong>{" "}{t("để tính tỷ lệ theo trọng số.")}</p>
        <div className="assessment-totals">
          {totals.map(({ label, count }) => (
            <div key={label}>
              <strong>{count}</strong>
              <span>{t(label)}</span>
            </div>
          ))}
        </div>
        {items.length === 0 && (
          <p className="muted">{t("Chưa có tiêu chí để đánh giá. Bạn có thể bổ sung yêu cầu từ JD trước.")}</p>
        )}
        {unknown > 0 && (
          <p className="assessment-reassurance">{t("Còn ")}{unknown}{t(" tiêu chí cần bổ sung hoặc xác nhận, chưa được tính vào tỷ lệ. Những điểm chưa rõ trong JD không phải kết luận về năng lực của bạn.")}</p>
        )}
        {items.length > 0 && unknown === 0 && (
          <p className="muted">{t("Tất cả tiêu chí hiện đã có kết quả đối chiếu. Bạn vẫn có thể trao đổi với nhà tuyển dụng về cách đáp ứng trong thực tế.")}</p>
        )}
      </section>
      {gaps.length > 0 && (
        <div className="notice amber">
          <strong>{t("Yêu cầu bắt buộc cần bổ sung")}</strong>
          <p>{t(gaps.map((item) => item.value).join(" · "))}</p>
        </div>
      )}
    </div>
  );
}
