"use client";

import { useState } from "react";
import Link from "next/link";
import { GitCompareArrows, History, RefreshCw } from "lucide-react";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { reassessWithNote } from "@/backend/matching/AssessmentActions";
import { compareAssessments } from "@/shared/matching/AssessmentComparison";
import type { Item } from "@/shared/matching/JobMatchingRules";

export type HistoryEntry = {
  id: string;
  percent: number | null;
  note: string;
  createdAt: string;
  items: Item[];
};

const outcomeText: Record<string, string> = {
  MET: "Đáp ứng",
  GAP: "Chưa đáp ứng",
  UNKNOWN: "Cần xác nhận",
  NEW: "Mới thêm",
  REMOVED: "Đã bỏ",
};

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Bangkok",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function AssessmentHistoryCompare({
  jobId,
  history,
}: {
  jobId: string;
  history: HistoryEntry[];
}) {
  const [currentId, setCurrentId] = useState(history[0]?.id ?? "");
  const [previousId, setPreviousId] = useState(history[1]?.id ?? history[0]?.id ?? "");

  const previousEntry = history.find((item) => item.id === previousId);
  const currentEntry = history.find((item) => item.id === currentId);

  const diff =
    history.length >= 2 && previousEntry && currentEntry && previousEntry.id !== currentEntry.id
      ? compareAssessments(
          { ...previousEntry, createdAt: new Date(previousEntry.createdAt) },
          { ...currentEntry, createdAt: new Date(currentEntry.createdAt) },
        )
      : null;

  return (
    <section className="card stack" aria-label="Lịch sử và so sánh các lần đối chiếu">
      <div className="aside-note">
        <span className="tile-icon lavender"><History size={19} /></span>
        <div>
          <SectionTitle detail="Mỗi lần đối chiếu lại được lưu thành một bản mới theo ngày, không ghi đè lên kết quả cũ.">
            Lịch sử & So sánh đối chiếu ({history.length})
          </SectionTitle>
        </div>
      </div>

      <ActionForm action={reassessWithNote.bind(null, jobId)}>
        {(pending) => (
          <div className="stack compact">
            <Field
              label="Ghi nhận thông tin mới từ doanh nghiệp hoặc cập nhật hồ sơ để đối chiếu lại"
              help="Ví dụ: Doanh nghiệp xác nhận cho làm online tuần thi, hoặc bạn vừa bổ sung kỹ năng mới."
            >
              <input
                name="note"
                maxLength={500}
                placeholder="Nhập thông tin vừa xác nhận với doanh nghiệp (tùy chọn)…"
              />
            </Field>
            <div className="actions">
              <button className="button secondary" disabled={pending}>
                <RefreshCw size={15} /> {pending ? "Đang lưu bản đối chiếu mới…" : "Lưu bản đối chiếu mới theo ngày"}
              </button>
              <Link className="button quiet" href={`/profile?job=${jobId}`}>Cập nhật hồ sơ trước</Link>
              <Link className="button quiet" href={`/jobs?job=${jobId}#job-detail`}>Cập nhật điều kiện JD</Link>
            </div>
          </div>
        )}
      </ActionForm>

      {history.length <= 1 ? (
        <div className="notice amber" role="status">
          <strong>Mới có {history.length} bản lưu đối chiếu</strong>
          <p>
            Hãy cập nhật thêm thông tin từ doanh nghiệp ở ô trên hoặc chỉnh sửa hồ sơ/JD rồi bấm{" "}
            <em>Lưu bản đối chiếu mới theo ngày</em> để so sánh sự thay đổi giữa hai lần đối chiếu.
          </p>
        </div>
      ) : (
        <div className="stack compact">
          <div className="aside-note">
            <GitCompareArrows size={18} />
            <strong>So sánh thay đổi giữa hai lần đối chiếu</strong>
          </div>
          <div className="two">
            <Field label="Lần đối chiếu trước">
              <select value={previousId} onChange={(event) => setPreviousId(event.target.value)}>
                {history.map((entry, idx) => (
                  <option key={entry.id} value={entry.id}>
                    #{history.length - idx} · {formatDateTime(entry.createdAt)} ·{" "}
                    {entry.percent === null ? "Chưa xác định" : `${entry.percent}%`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Lần đối chiếu so sánh">
              <select value={currentId} onChange={(event) => setCurrentId(event.target.value)}>
                {history.map((entry, idx) => (
                  <option key={entry.id} value={entry.id}>
                    #{history.length - idx} · {formatDateTime(entry.createdAt)} ·{" "}
                    {entry.percent === null ? "Chưa xác định" : `${entry.percent}%`}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {!diff ? (
            <p className="muted">Hãy chọn hai lần đối chiếu khác nhau để xem chi tiết thay đổi.</p>
          ) : (
            <div className="stack compact compare-box">
              <div className="section-heading-row">
                <strong>{diff.summary}</strong>
                {diff.percentDelta !== null && (
                  <span className={`tag ${diff.percentDelta > 0 ? "green" : diff.percentDelta < 0 ? "danger" : "neutral"}`}>
                    {diff.percentDelta > 0 ? `+${diff.percentDelta}%` : `${diff.percentDelta}%`}
                  </span>
                )}
              </div>
              {diff.newlyMet.length > 0 && (
                <div>
                  <small><strong>Tiêu chí mới đáp ứng ({diff.newlyMet.length})</strong></small>
                  <ul className="compare-list">
                    {diff.newlyMet.map((item) => (
                      <li key={`met-${item.id}`}>
                        {item.label}: {outcomeText[item.previous]} → <strong>Đáp ứng</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {diff.newlyGapped.length > 0 && (
                <div>
                  <small><strong>Tiêu chí chuyển sang chưa đáp ứng ({diff.newlyGapped.length})</strong></small>
                  <ul className="compare-list">
                    {diff.newlyGapped.map((item) => (
                      <li key={`gap-${item.id}`}>
                        {item.label}: {outcomeText[item.previous]} → <strong>Chưa đáp ứng</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {diff.resolvedUnknowns.length > 0 && (
                <div>
                  <small><strong>Mục chưa rõ đã được làm rõ ({diff.resolvedUnknowns.length})</strong></small>
                  <ul className="compare-list">
                    {diff.resolvedUnknowns.map((item) => (
                      <li key={`res-${item.id}`}>
                        {item.label}: Cần xác nhận → <strong>{outcomeText[item.current]}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {diff.otherChanges.length > 0 && (
                <div>
                  <small><strong>Thay đổi khác ({diff.otherChanges.length})</strong></small>
                  <ul className="compare-list">
                    {diff.otherChanges.map((item) => (
                      <li key={`oth-${item.id}`}>
                        {item.label}: {outcomeText[item.previous]} → {outcomeText[item.current]}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {history.length > 0 && (
        <details className="disclosure">
          <summary>Danh sách các bản đối chiếu đã lưu ({history.length})</summary>
          <div className="stack compact disclosure-content">
            {history.map((entry, idx) => (
              <Link
                key={entry.id}
                href={`/jobs/${jobId}/match?assessment=${entry.id}`}
                className="row-link"
              >
                <div>
                  <strong>
                    Lần #{history.length - idx} · {entry.percent === null ? "Chưa xác định" : `${entry.percent}%`}
                  </strong>
                  <small>
                    {formatDateTime(entry.createdAt)}
                    {entry.note ? ` · ${entry.note}` : ""}
                  </small>
                </div>
              </Link>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
