"use client";

import { useState } from "react";
import Link from "next/link";
import { GitCompareArrows, History, RefreshCw } from "lucide-react";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Disclosure, Field, SectionTitle } from "@/frontend/components/SharedUi";
import { reassessWithNote } from "@/backend/matching/AssessmentActions";
import { compareAssessments } from "@/shared/matching/AssessmentComparison";
import type { Item } from "@/shared/matching/JobMatchingRules";

export type HistoryEntry = {
  id: string;
  jobRevision: number;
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
  currentViewingId,
}: {
  jobId: string;
  history: HistoryEntry[];
  currentViewingId: string;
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
    <section id="match-history" className="card stack match-history" aria-label="Lịch sử và so sánh các lần đối chiếu">
      <div className="aside-note">
        <span className="tile-icon lavender">
          <History size={19} aria-hidden="true" />
        </span>
        <div>
          <SectionTitle detail="Mỗi lần đối chiếu lại được lưu thành một bản riêng theo ngày và phiên bản JD/hồ sơ, không ghi đè lên kết quả cũ.">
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
                <RefreshCw size={15} aria-hidden="true" />{" "}
                {pending ? "Đang lưu bản đối chiếu mới…" : "Lưu bản đối chiếu mới theo ngày"}
              </button>
              <Link className="button quiet" href={`/profile?job=${jobId}`}>
                Cập nhật hồ sơ trước
              </Link>
              <Link className="button quiet" href={`/jobs?job=${jobId}#job-detail`}>
                Cập nhật điều kiện JD
              </Link>
            </div>
          </div>
        )}
      </ActionForm>

      {history.length <= 1 ? (
        <div className="notice amber" role="status">
          <strong>Mới có {history.length} bản lưu đối chiếu</strong>
          <p>
            Hãy cập nhật thêm thông tin từ doanh nghiệp ở ô trên hoặc chỉnh sửa hồ sơ/JD rồi bấm{" "}
            <em>Lưu bản đối chiếu mới theo ngày</em> để so sánh chi tiết thay đổi giữa hai lần đối chiếu.
          </p>
        </div>
      ) : (
        <div className="stack compact">
          <div className="aside-note">
            <GitCompareArrows size={18} aria-hidden="true" />
            <strong>So sánh thay đổi giữa hai lần đối chiếu bất kỳ</strong>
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

          {diff ? (
            <div className="compare-box stack compact">
              <p>
                <strong>{diff.summary}</strong>
              </p>
              {currentEntry?.note && (
                <p className="muted">
                  <strong>Ghi chú lần so sánh:</strong> {currentEntry.note}
                </p>
              )}
              {diff.newlyMet.length > 0 && (
                <div>
                  <strong style={{ color: "#206247" }}>Mới đáp ứng ({diff.newlyMet.length})</strong>
                  <ul className="compare-list">
                    {diff.newlyMet.map((change) => (
                      <li key={`met-${change.id}`}>
                        {change.label} ({outcomeText[change.previous]} → {outcomeText[change.current]})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {diff.resolvedUnknowns.length > 0 && (
                <div>
                  <strong style={{ color: "#2b5aa0" }}>Đã làm rõ ({diff.resolvedUnknowns.length})</strong>
                  <ul className="compare-list">
                    {diff.resolvedUnknowns.map((change) => (
                      <li key={`res-${change.id}`}>
                        {change.label} ({outcomeText[change.previous]} → {outcomeText[change.current]})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {diff.newlyGapped.length > 0 && (
                <div>
                  <strong style={{ color: "#a22e24" }}>Cần bổ sung thêm ({diff.newlyGapped.length})</strong>
                  <ul className="compare-list">
                    {diff.newlyGapped.map((change) => (
                      <li key={`gap-${change.id}`}>
                        {change.label} ({outcomeText[change.previous]} → {outcomeText[change.current]})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="muted">Hãy chọn hai bản đối chiếu khác nhau để xem chi tiết thay đổi.</p>
          )}
        </div>
      )}

      {history.length > 1 && (
        <Disclosure label="Xem tất cả các lần đối chiếu đã lưu">
          <ol className="stack compact">
            {history.map((entry, index) => (
              <li key={entry.id}>
                <Link
                  className="row-link"
                  aria-current={entry.id === currentViewingId ? "page" : undefined}
                  href={`/jobs/${jobId}/match?assessment=${entry.id}`}
                >
                  <div>
                    <strong>
                      Lần {history.length - index} ·{" "}
                      {entry.percent === null ? "Chưa xác định" : `${entry.percent}% phù hợp`}
                    </strong>
                    <small>
                      {formatDateTime(entry.createdAt)} · JD v{entry.jobRevision}
                      {entry.note ? ` · ${entry.note}` : ""}
                    </small>
                  </div>
                  {entry.id === currentViewingId && <span className="tag lavender">Đang xem</span>}
                </Link>
              </li>
            ))}
          </ol>
        </Disclosure>
      )}
    </section>
  );
}
