"use client";

import { useT } from "@/frontend/i18n/useT";
import { useState } from "react";
import { FileSearch, Plus } from "lucide-react";
import type { StructuredJdExtraction, Suggestion } from "@/shared/jobs/JobRequirementExtraction";
import { categoryLabels, criterionLabels } from "./JobRequirementLabels";
import { Field } from "@/frontend/components/SharedUi";

export function JDImporter({
  initialText,
  remaining,
  onAdd,
  onTextChange,
  onSessionsDetected,
}: {
  initialText: string;
  remaining: number;
  onAdd: (items: Suggestion[]) => number;
  onTextChange: (nextText: string) => void;
  onSessionsDetected?: (sessions: number | null) => void;
}) {
  const t = useT();
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState<StructuredJdExtraction | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function analyze() {
    setPending(true);
    setError("");
    setResult(null);
    setMessage("");
    try {
      const response = await fetch("/api/jobs/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data: Partial<StructuredJdExtraction> & { error?: string } = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Chưa phân tích được JD. Bạn có thể thử lại hoặc thêm tiêu chí thủ công.");
        return;
      }
      const extraction = data as StructuredJdExtraction;
      setResult(extraction);
      setSelected(extraction.suggestions.map((_, index) => index));
      onSessionsDetected?.(extraction.sessionsPerWeek);
      setMessage(
        extraction.suggestions.length
          ? `Có ${extraction.suggestions.length} gợi ý. Chọn các mục muốn thêm rồi kiểm tra song song với JD gốc.`
          : "Chưa nhận diện được tiêu chí. Bạn có thể thêm thủ công.",
      );
    } catch {
      setError("Chưa phân tích được JD. Bạn có thể thử lại hoặc thêm tiêu chí thủ công.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="jd-import stack">
      <div className="aside-note">
        <span className="tile-icon lavender">
          <FileSearch size={21} />
        </span>
        <div>
          <h2>{t("Bắt đầu từ nội dung JD")}</h2>
          <p>{t("Dán phần yêu cầu, kinh nghiệm và lịch làm việc để gợi ý tiêu chí an toàn trên máy chủ.")}</p>
        </div>
      </div>
      <Field
        label={t("Nội dung JD gốc")}
        help={t("Bạn có thể lưu URL nguồn ở ô liên kết phía trên và dán phần văn bản cần phân tích vào đây. Mọi tiêu chí gợi ý cần được bạn xác nhận trước khi đối chiếu.")}
      >
        <textarea
          name="jdText"
          rows={6}
          readOnly={pending}
          maxLength={20000}
          value={text}
          onChange={(event) => {
            const next = event.target.value;
            setText(next);
            setResult(null);
            setMessage("");
            setError("");
            onTextChange(next);
          }}
          placeholder={
            t("Yêu cầu bắt buộc:\n- Có kiến thức HTML, CSS và JavaScript\n- Tối thiểu 6 tháng kinh nghiệm\n- Thứ 2 09:00-12:00 (3 buổi/tuần)\nƯu tiên:\n- Biết React")
          }
        />
      </Field>
      <button className="button secondary fit" type="button" disabled={pending || !text.trim()} onClick={analyze}>
        <FileSearch size={16} aria-hidden="true" /> {t(pending ? "Đang phân tích JD…" : "Gợi ý yêu cầu từ JD")}
      </button>
      {error && (
        <p className="notice amber" role="alert">
          {t(error)}
        </p>
      )}
      {message && (
        <p className="jd-feedback" role="status">
          {t(message)}
        </p>
      )}
      {result && (
        <>
          {result.limited && (
            <p className="notice amber">{t("Đã đạt giới hạn 30 gợi ý. Hãy chia JD thành phần nhỏ hơn và kiểm tra những dòng chưa nhận diện.")}</p>
          )}
          {result.warnings.length > 0 && (
            <ul className="notice amber stack compact" role="status">
              {result.warnings.map((warning, idx) => (
                <li key={idx}>{t(warning)}</li>
              ))}
            </ul>
          )}
          {result.suggestions.length > 0 && (
            <div className="stack compact jd-suggestions">
              {result.suggestions.map((item, index) => (
                <label className="jd-suggestion" key={index}>
                  <input
                    type="checkbox"
                    checked={selected.includes(index)}
                    onChange={(event) =>
                      setSelected(
                        event.target.checked ? [...selected, index] : selected.filter((value) => value !== index),
                      )
                    }
                  />
                  <span>
                    <strong>{t(item.value)}</strong>
                    <span className="jd-suggestion-tags">
                      <span className="tag lavender">{t(criterionLabels[item.kind])}</span>
                      <span className={`tag ${item.type === "UNCLEAR" ? "amber" : "neutral"}`}>
                        {t(categoryLabels[item.type])}
                      </span>
                    </span>
                    <q>{item.sourceText}</q>
                    <small>{t(item.hint)}</small>
                  </span>
                </label>
              ))}
            </div>
          )}
          {result.suggestions.length > 0 && (
            <div className="stack compact">
              <button
                type="button"
                className="button primary fit"
                disabled={!selected.length || selected.length > remaining}
                onClick={() => {
                  const count = onAdd(result.suggestions.filter((_, index) => selected.includes(index)));
                  setResult({ ...result, suggestions: [] });
                  setSelected([]);
                  setMessage(
                    `Đã thêm ${count} tiêu chí mới; bỏ qua mục trùng. Hãy kiểm tra và đánh dấu xác nhận từng mục ở cột bên phải.`,
                  );
                }}
              >
                <Plus size={16} />{t(" Thêm ")}{selected.length}{t(" gợi ý vào yêu cầu")}</button>
              {selected.length > remaining && (
                <small>{t("Chỉ còn chỗ cho ")}{remaining}{t(" tiêu chí. Bỏ chọn một số gợi ý hoặc xóa mục không cần thiết.")}</small>
              )}
            </div>
          )}
          {!!result.unparsed.length && (
            <details className="jd-unparsed">
              <summary>{result.unparsed.length}{t(" dòng cần bạn đọc và bổ sung thủ công")}</summary>
              <p>{t("Những dòng này vẫn nằm trong JD gốc, chưa được dùng để tính điểm.")}</p>
              <ul>
                {result.unparsed.map((line, index) => (
                  <li key={index}>{t(line)}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
