"use client";

import { useRef, useState } from "react";
import { FileSearch, UploadCloud } from "lucide-react";
import { SectionTitle } from "@/frontend/components/SharedUi";
import type { CvDraft } from "@/shared/profile/CvDraft";
import { maxCvSizeBytes } from "@/shared/profile/CvUploadRules";

const labels = { major: "Chuyên ngành", skills: "Kỹ năng", experience: "Kinh nghiệm", projects: "Dự án cá nhân" } as const;

export function CvImport({ onApply }: { onApply: (draft: CvDraft) => number }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const inFlight = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File>();
  const [draft, setDraft] = useState<CvDraft>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const select = (next?: File) => {
    inFlight.current?.abort();
    inFlight.current = null;
    setFile(next); setDraft(undefined); setMessage(""); setError(""); setPending(false);
  };
  async function readCv() {
    if (!file || inFlight.current) return;
    if (file.size > maxCvSizeBytes) {
      setError("CV vượt quá 5 MB. Hãy chọn tệp nhỏ hơn hoặc nhập thủ công.");
      return;
    }
    const controller = new AbortController();
    inFlight.current = controller;
    setDraft(undefined); setMessage(""); setError(""); setPending(true);
    try {
      const response = await fetch("/api/profile/extract-cv", {
        method: "POST", headers: { "Content-Type": "application/pdf" }, body: file, signal: controller.signal,
      });
      const data: { draft?: CvDraft; hasText?: boolean; error?: string } = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) setError(data.error ?? "Chưa đọc được CV. Hãy thử lại hoặc nhập thủ công.");
      else if (data.draft && Object.keys(data.draft).length) {
        setDraft(data.draft);
        setMessage("Kiểm tra nội dung trích xuất trước khi điền vào hồ sơ.");
      } else {
        setMessage(data.hasText ? "Chưa nhận diện được mục thông tin. Bạn có thể nhập hồ sơ thủ công." : "PDF chưa có văn bản đọc được. Bạn có thể nhập hồ sơ thủ công.");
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

  return <section className="card stack">
    <SectionTitle detail="Bạn có thể dùng CV PDF tối đa 5 MB để điền nhanh, hoặc nhập hồ sơ bên dưới.">CV đính kèm</SectionTitle>
    <label className="upload">
      <UploadCloud size={24} aria-hidden="true" />
      <span>Chọn tệp PDF</span>
      <input ref={fileInput} name="cv" type="file" accept=".pdf,application/pdf" onChange={(event) => select(event.target.files?.[0])} />
    </label>
    {file && <div className="actions">
      <button type="button" className="button secondary" disabled={pending} onClick={readCv}><FileSearch size={16} aria-hidden="true" />{pending ? "Đang đọc CV…" : "Gợi ý thông tin từ CV"}</button>
      <button type="button" className="button quiet" onClick={() => { if (fileInput.current) fileInput.current.value = ""; select(); }}>Bỏ tệp đã chọn</button>
    </div>}
    {error && <p role="alert" className="notice amber">{error}</p>}
    <p role="status" className="muted">{message}</p>
    {draft && <div className="preview-block stack compact">
      <dl className="draft-values">{Object.entries(draft).map(([key, value]) => <div key={key}><dt>{labels[key as keyof CvDraft]}</dt><dd>{value}</dd></div>)}</dl>
      <button type="button" className="button primary fit" onClick={() => {
        const count = onApply(draft);
        setDraft(undefined);
        setMessage(count ? `Đã điền ${count} trường còn trống. Bạn có thể chỉnh lại trước khi lưu.` : "Các trường tương ứng đã có nội dung. Bạn có thể chỉnh trực tiếp bên dưới.");
      }}>Điền vào các ô trống</button>
    </div>}
  </section>;
}
