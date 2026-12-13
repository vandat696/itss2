"use client";

import { useState } from "react";
import { FileSearch, Globe, Plus } from "lucide-react";
import {
  extractRequirements,
  type Extraction,
  type StructuredJdExtraction,
  type Suggestion,
} from "./JobRequirementExtraction";
import { categoryLabels, criterionLabels } from "./JobRequirementLabels";
import { Field } from "@/frontend/components/SharedUi";

type ImporterProps = {
  initialText: string;
  sourceUrl: string;
  remaining: number;
  onAdd: (items: Suggestion[]) => number;
  onTextChange: (nextText: string) => void;
  onSessionsDetected?: (sessions: number | null) => void;
};

export function JDImporter({
  initialText,
  sourceUrl,
  remaining,
  onAdd,
  onTextChange,
  onSessionsDetected,
}: ImporterProps) {
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState<Extraction | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loadingUrl, setLoadingUrl] = useState(false);

  function applyExtraction(extraction: Extraction, extraWarnings: string[] = []) {
    setResult(extraction);
    setSelected(extraction.suggestions.map((_, index) => index));
    setWarnings(extraWarnings);
    if (extraction.sessionsPerWeek !== null && onSessionsDetected) {
      onSessionsDetected(extraction.sessionsPerWeek);
    }
    setMessage(
      extraction.suggestions.length
        ? `Có ${extraction.suggestions.length} gợi ý. Chọn các mục muốn thêm rồi kiểm tra song song với JD gốc.`
        : "Chưa nhận diện được tiêu chí. Bạn có thể thêm thủ công và kiểm tra nội dung gốc bên dưới.",
    );
  }

  async function extractFromApi() {
    setLoadingUrl(true);
    setMessage("");
    setWarnings([]);
    try {
      const response = await fetch("/api/jobs/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, url: sourceUrl }),
      });
      const payload = (await response.json()) as StructuredJdExtraction & { text?: string; error?: string };
      if (!response.ok) {
        setMessage(payload.error ?? "Chưa thể trích xuất từ URL. Hãy dán trực tiếp nội dung JD gốc.");
        return;
      }
      if (payload.text && !text.trim()) {
        setText(payload.text);
        onTextChange(payload.text);
      }
      applyExtraction(payload, payload.warnings ?? []);
    } catch {
      setMessage("Không thể gọi API trích xuất lúc này. Bạn có thể dán văn bản JD và trích xuất tại máy.");
    } finally {
      setLoadingUrl(false);
    }
  }

  return (
    <section className="jd-import stack">
      <div className="aside-note">
        <span className="tile-icon lavender"><FileSearch size={21} /></span>
        <div>
          <h2>Nội dung JD gốc & Trích xuất</h2>
          <p>Dán JD gốc hoặc trích xuất qua URL nguồn để đối chiếu song song với các tiêu chí.</p>
        </div>
      </div>
      <Field
        label="Nội dung JD gốc"
        help="Mỗi tiêu chí trích xuất đều kèm đoạn văn bản gốc và cần bạn xác nhận trước khi đánh giá."
      >
        <textarea
          name="jdText"
          rows={9}
          maxLength={20000}
          value={text}
          onChange={(event) => {
            const next = event.target.value;
            setText(next);
            setResult(null);
            setMessage("");
            setWarnings([]);
            onTextChange(next);
          }}
          placeholder={"Yêu cầu bắt buộc:\n- Có kiến thức HTML, CSS và JavaScript\n- Tối thiểu 6 tháng kinh nghiệm\n- Thứ 2 09:00-12:00 (3 buổi/tuần)\nƯu tiên:\n- Biết React"}
        />
      </Field>
      <div className="actions">
        <button
          className="button secondary fit"
          type="button"
          disabled={!text.trim()}
          onClick={() => applyExtraction(extractRequirements(text))}
        >
          <FileSearch size={16} /> Gợi ý yêu cầu từ JD
        </button>
        {sourceUrl.trim() && (
          <button
            className="button quiet fit"
            type="button"
            disabled={loadingUrl}
            onClick={extractFromApi}
          >
            <Globe size={16} /> {loadingUrl ? "Đang trích xuất…" : "Trích xuất qua API (URL/Văn bản)"}
          </button>
        )}
      </div>
      {message && <p className="jd-feedback" role="status">{message}</p>}
      {warnings.map((warning, index) => (
        <p className="notice amber" key={index} role="status">{warning}</p>
      ))}
      {result && (
        <>
          {result.limited && (
            <p className="notice amber">
              Đã đạt giới hạn 30 gợi ý. Hãy chia JD thành phần nhỏ hơn và kiểm tra những dòng chưa nhận diện.
            </p>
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
                    <strong>{item.value}</strong>
                    <span className="jd-suggestion-tags">
                      <span className="tag lavender">{criterionLabels[item.kind]}</span>
                      <span className={`tag ${item.type === "UNCLEAR" ? "amber" : "neutral"}`}>
                        {categoryLabels[item.type]}
                      </span>
                    </span>
                    <q>{item.sourceText}</q>
                    <small>{item.hint}</small>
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
                <Plus size={16} /> Thêm {selected.length} gợi ý vào yêu cầu
              </button>
              {selected.length > remaining && (
                <small>
                  Chỉ còn chỗ cho {remaining} tiêu chí. Bỏ chọn một số gợi ý hoặc xóa mục không cần thiết.
                </small>
              )}
            </div>
          )}
          {!!result.unparsed.length && (
            <details className="jd-unparsed">
              <summary>{result.unparsed.length} dòng cần bạn đọc và bổ sung thủ công</summary>
              <p>Những dòng này vẫn nằm trong JD gốc, chưa được dùng để tính điểm.</p>
              <ul>
                {result.unparsed.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
