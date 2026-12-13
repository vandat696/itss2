import { Info } from "lucide-react";
import { assessmentSummary, type Item } from "@/shared/matching/JobMatchingRules";

export function JobMatchScoreSummary({
  percent,
  items,
  sourceUrl,
}: {
  percent: number | null;
  items: Item[];
  sourceUrl?: string | null;
}) {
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
          <h2>{percent === null ? "Chưa xác định mức độ phù hợp" : "Mức độ phù hợp tham khảo"}</h2>
          <p>
            {percent === null
              ? "Mẫu số bằng 0 vì chưa đủ thông tin đối chiếu. Hệ thống không gán thành 0%."
              : `Tính theo trọng số (Bắt buộc = 2, Ưu tiên = 1) trên ${assessed}/${items.length} tiêu chí đủ dữ liệu.`}
          </p>
        </div>
        {percent !== null ? (
          <strong className="score-number">{percent}%</strong>
        ) : (
          <span className="tag amber">Chưa xác định</span>
        )}
      </section>
      <section className="assessment-overview card stack" aria-label="Phạm vi kết quả đánh giá">
        <p>
          <strong>{assessed} / {items.length} tiêu chí đủ thông tin</strong> được đưa vào mẫu số tính tỷ lệ.
        </p>
        <div className="non-probability-note">
          <Info size={16} aria-hidden="true" />
          <span>
            <strong>Lưu ý:</strong> Tỷ lệ (%) chỉ giúp bạn so sánh hồ sơ hiện tại với các điều kiện JD đã xác nhận,{" "}
            <strong>không phải xác suất trúng tuyển</strong>.
          </span>
        </div>
        <div className="assessment-totals">
          {totals.map(({ label, count }) => (
            <div key={label}>
              <strong>{count}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        {items.length === 0 && (
          <p className="muted">Chưa có tiêu chí để đánh giá. Bạn có thể bổ sung yêu cầu từ JD trước.</p>
        )}
        {unknown > 0 && (
          <p className="assessment-reassurance">
            Còn {unknown} tiêu chí cần bổ sung hoặc xác nhận, chưa được tính vào tỷ lệ. Những điểm chưa rõ trong JD
            không phải kết luận về năng lực của bạn.
          </p>
        )}
        {items.length > 0 && unknown === 0 && (
          <p className="muted">
            Tất cả tiêu chí hiện đã có kết quả đối chiếu. Bạn vẫn có thể trao đổi với nhà tuyển dụng về cách đáp ứng
            trong thực tế.
          </p>
        )}
        {sourceUrl && (
          <small>
            Nguồn JD:{" "}
            <a className="text-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
              {sourceUrl}
            </a>
          </small>
        )}
      </section>
      {gaps.length > 0 && (
        <div className="notice amber">
          <strong>Yêu cầu bắt buộc cần bổ sung</strong>
          <p>{gaps.map((item) => item.value).join(" · ")}</p>
        </div>
      )}
    </div>
  );
}
