"use client";

import { useT } from "@/frontend/i18n/useT";
import { useRef, useState } from "react";
import { FileSearch, UploadCloud } from "lucide-react";
import { SectionTitle } from "@/frontend/components/SharedUi";
import type { CvExtractionResult } from "@/shared/career/CareerTypes";
import { maxCvSizeBytes } from "@/shared/profile/CvUploadRules";

export type CvApplyDraft = {
  major?: string;
  skills?: string;
  months?: string;
  experience?: string;
  projects?: string;
};

const labels: Record<keyof CvApplyDraft, string> = {
  major: "Chuyên ngành",
  skills: "Kỹ năng",
  months: "Số tháng kinh nghiệm",
  experience: "Kinh nghiệm",
  projects: "Dự án cá nhân",
};

export function CvImport({ onApply, title = "CV đính kèm (PDF / DOCX)" }: {
  onApply: (draft: CvApplyDraft) => number;
  title?: string;
}) {
  const t = useT();
  const fileInput = useRef<HTMLInputElement>(null);
  const inFlight = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File>();
  const [draft, setDraft] = useState<CvApplyDraft>();
  const [warnings, setWarnings] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const select = (next?: File) => {
    inFlight.current?.abort();
    inFlight.current = null;
    setFile(next);
    setDraft(undefined);
    setWarnings([]);
    setMessage("");
    setError("");
    setPending(false);
  };

  async function readCv() {
    if (!file || inFlight.current) return;
    if (file.size > maxCvSizeBytes) {
      setError("CV vượt quá 5 MB. Hãy chọn tệp nhỏ hơn hoặc nhập thủ công.");
      return;
    }
    const controller = new AbortController();
    inFlight.current = controller;
    setDraft(undefined);
    setWarnings([]);
    setMessage("");
    setError("");
    setPending(true);
    try {
      const formData = new FormData();
      formData.append("cv", file);
      const response = await fetch("/api/profile/extract-cv", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
      const data: Partial<CvExtractionResult> & { error?: string } = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setError(data.error ?? "Chưa đọc được CV. Hãy thử lại hoặc nhập thủ công.");
        return;
      }
      setWarnings(data.warnings ?? []);
      const extracted = data.extracted;
      const nextDraft: CvApplyDraft = {};
      if (extracted?.major) nextDraft.major = extracted.major;
      if (extracted?.skills?.length) nextDraft.skills = extracted.skills.join(", ");
      if (extracted?.months !== undefined && extracted.months !== null) nextDraft.months = String(extracted.months);
      if (extracted?.experienceSnippet) nextDraft.experience = extracted.experienceSnippet;
      if (extracted?.projectsSnippet) nextDraft.projects = extracted.projectsSnippet;

      if (Object.keys(nextDraft).length > 0) {
        setDraft(nextDraft);
        setMessage("Kiểm tra nội dung trích xuất trước khi điền vào hồ sơ (chỉ điền vào các ô còn trống).");
      } else {
        setMessage(
          data.rawTextLength
            ? "Chưa nhận diện được mục thông tin rõ ràng. Bạn có thể nhập hồ sơ thủ công bên dưới."
            : "Tệp CV chưa có văn bản đọc được (có thể là PDF scan). Bạn có thể nhập hồ sơ thủ công bên dưới.",
        );
      }
    } catch {
      if (!controller.signal.aborted) setError("Chưa đọc được CV. Hãy thử lại hoặc nhập thủ công.");
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setPending(false);
      }
    }
  }

  return (
    <section className="card stack">
      <SectionTitle detail={t("Hỗ trợ tệp CV PDF (có text, tối đa 12 trang) hoặc DOCX tối đa 5 MB để điền nhanh, hoặc nhập thủ công bên dưới.")}>
        {t(title)}
      </SectionTitle>
      <label className="upload">
        <UploadCloud size={24} aria-hidden="true" />
        <span>{t(file ? file.name : "Chọn tệp PDF hoặc DOCX")}</span>
        <input
          ref={fileInput}
          name="cv"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(event) => select(event.target.files?.[0])}
        />
      </label>
      {file && (
        <div className="actions">
          <button type="button" className="button secondary" disabled={pending} onClick={readCv}>
            <FileSearch size={16} aria-hidden="true" />
            {t(pending ? "Đang đọc CV…" : "Gợi ý thông tin từ CV")}
          </button>
          <button
            type="button"
            className="button quiet"
            onClick={() => {
              if (fileInput.current) fileInput.current.value = "";
              select();
            }}
          >{t("Bỏ tệp đã chọn")}</button>
        </div>
      )}
      {error && (
        <p role="alert" className="notice amber">
          {t(error)}
        </p>
      )}
      {warnings.length > 0 && (
        <ul className="notice amber stack compact" role="status">
          {warnings.map((warning, index) => (
            <li key={index}>{t(warning)}</li>
          ))}
        </ul>
      )}
      {message && (
        <p role="status" className="muted">
          {t(message)}
        </p>
      )}
      {draft && (
        <div className="preview-block stack compact">
          <dl className="draft-values">
            {Object.entries(draft).map(([key, value]) => (
              <div key={key}>
                <dt>{t(labels[key as keyof CvApplyDraft])}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            className="button primary fit"
            onClick={() => {
              const count = onApply(draft);
              setDraft(undefined);
              setMessage(
                count
                  ? `Đã điền ${count} trường còn trống. Bạn có thể chỉnh lại trước khi lưu.`
                  : "Các trường tương ứng đã có nội dung. Bạn có thể chỉnh trực tiếp bên dưới.",
              );
            }}
          >{t("Điền vào các ô trống")}</button>
        </div>
      )}
    </section>
  );
}
