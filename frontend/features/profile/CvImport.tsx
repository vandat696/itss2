"use client";

import { useT } from "@/frontend/i18n/useT";
import { useRef, useState } from "react";
import { FileSearch, Sparkles, Undo2, UploadCloud } from "lucide-react";
import { SectionTitle } from "@/frontend/components/SharedUi";
import type { CvExtractionResult } from "@/shared/career/CareerTypes";
import { maxCvSizeBytes } from "@/shared/profile/CvUploadRules";

export type CvApplyDraft = {
  major?: string;
  year?: string;
  skills?: string;
  months?: string;
  experience?: string;
  projects?: string;
};

const labels: Record<keyof CvApplyDraft, string> = {
  major: "Chuyên ngành",
  year: "Khóa / Năm học",
  skills: "Kỹ năng",
  months: "Số tháng kinh nghiệm",
  experience: "Kinh nghiệm",
  projects: "Dự án cá nhân",
};

export function CvImport({
  onApply,
  onUndo,
  canUndo = false,
  title = "CV đính kèm (PDF / DOCX)",
}: {
  onApply: (draft: CvApplyDraft) => number;
  onUndo?: () => void;
  canUndo?: boolean;
  title?: string;
}) {
  const t = useT();
  const fileInput = useRef<HTMLInputElement>(null);
  const inFlight = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File>();
  const [appliedDraft, setAppliedDraft] = useState<CvApplyDraft>();
  const [usedAi, setUsedAi] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function readCv(targetFile?: File) {
    const activeFile = targetFile ?? file;
    if (!activeFile) return;

    inFlight.current?.abort();
    inFlight.current = null;

    if (activeFile.size > maxCvSizeBytes) {
      setError("CV vượt quá 5 MB. Hãy chọn tệp nhỏ hơn hoặc nhập thủ công.");
      setPending(false);
      return;
    }

    const controller = new AbortController();
    inFlight.current = controller;
    setAppliedDraft(undefined);
    setUsedAi(false);
    setWarnings([]);
    setMessage("");
    setError("");
    setPending(true);

    try {
      const formData = new FormData();
      formData.append("cv", activeFile);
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
      setUsedAi(Boolean(data.usedAi));

      const extracted = data.extracted;
      const nextDraft: CvApplyDraft = {};
      if (extracted?.major) nextDraft.major = extracted.major;
      if (extracted?.year) nextDraft.year = extracted.year;
      if (extracted?.skills?.length) nextDraft.skills = extracted.skills.join(", ");
      if (extracted?.months !== undefined && extracted.months !== null) nextDraft.months = String(extracted.months);
      if (extracted?.experienceSnippet) nextDraft.experience = extracted.experienceSnippet;
      if (extracted?.projectsSnippet) nextDraft.projects = extracted.projectsSnippet;

      if (Object.keys(nextDraft).length > 0) {
        const count = onApply(nextDraft);
        setAppliedDraft(nextDraft);
        setMessage(
          count > 0
            ? `Đã tự động điền ${count} trường từ CV vào biểu mẫu. Hãy kiểm tra lại trước khi lưu.`
            : "Đã trích xuất thông tin từ CV. Bạn có thể chỉnh lại trực tiếp bên dưới.",
        );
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

  const select = (next?: File) => {
    inFlight.current?.abort();
    inFlight.current = null;
    setFile(next);
    setAppliedDraft(undefined);
    setUsedAi(false);
    setWarnings([]);
    setMessage("");
    setError("");
    setPending(false);
    if (next) {
      void readCv(next);
    }
  };

  return (
    <section className="card stack">
      <SectionTitle detail={t("Hỗ trợ tệp CV PDF (có text, tối đa 12 trang) hoặc DOCX tối đa 5 MB. Hệ thống sẽ tự động phân tích và điền nhanh vào biểu mẫu.")}>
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
      {(file || canUndo) && (
        <div className="actions">
          {file && (
            <>
              <button type="button" className="button secondary" disabled={pending} onClick={() => void readCv(file)}>
                <FileSearch size={16} aria-hidden="true" />
                {t(pending ? "Đang phân tích CV…" : "Phân tích lại CV")}
              </button>
              <button
                type="button"
                className="button quiet"
                onClick={() => {
                  if (fileInput.current) fileInput.current.value = "";
                  select();
                }}
              >{t("Bỏ tệp đã chọn")}</button>
            </>
          )}
          {canUndo && onUndo && (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                onUndo();
                setAppliedDraft(undefined);
                setMessage("Đã hoàn tác về thông tin trước khi nhập CV.");
              }}
            >
              <Undo2 size={16} aria-hidden="true" />
              {t("Hoàn tác")}
            </button>
          )}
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
      {(message || usedAi) && (
        <div className="ai-cv-status-row" role="status">
          {usedAi && (
            <span className="ai-badge">
              <Sparkles size={13} aria-hidden="true" />
              {t("Đã phân tích bằng AI")}
            </span>
          )}
          {message && <p className="muted">{t(message)}</p>}
        </div>
      )}
      {appliedDraft && (
        <div className="preview-block stack compact">
          <dl className="draft-values">
            {Object.entries(appliedDraft).map(([key, value]) => (
              <div key={key}>
                <dt>{t(labels[key as keyof CvApplyDraft])}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
