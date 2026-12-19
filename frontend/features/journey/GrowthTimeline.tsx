"use client";

import { useState, useTransition } from "react";
import { ArrowUpRight, CalendarDays, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/frontend/components/ConfirmDialog";
import { useT } from "@/frontend/i18n/useT";
import type { GrowthRecordData } from "@/shared/career/CareerTypes";
import { Empty, SectionTitle } from "@/frontend/components/SharedUi";
import { dueDateLabel } from "@/shared/milestones/MilestoneRules";

export function GrowthTimeline({
  records,
  onDelete,
}: {
  records: GrowthRecordData[];
  onDelete?: (id: string) => Promise<void>;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const normalizedQuery = query.trim().toLowerCase();
  const visibleRecords = normalizedQuery
    ? records.filter((record) => {
        const haystack = [
          record.title,
          record.knowledge,
          record.experienceGained ?? "",
          record.projectsGained ?? "",
          record.job?.title ?? "",
          record.job?.company ?? "",
          record.milestone?.title ?? "",
          ...record.skillsGained,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : records;

  return (
    <section className="card stack" id="growth-timeline" aria-label={t("Timeline thành quả phát triển")}>
      <div className="aside-note">
        <span className="tile-icon blue">
          <CalendarDays size={19} aria-hidden="true" />
        </span>
        <div>
          <SectionTitle detail={t("Các bản ghi thành quả được sắp xếp theo ngày thực hiện mới nhất trước, hiển thị rõ mục tiêu, tiêu chí, kiến thức và minh chứng.")}>{t(`Timeline phát triển (${records.length})`)}
          </SectionTitle>
        </div>
      </div>

      {records.length > 1 && (
        <div className="timeline-toolbar">
          <input
            type="search"
            className="timeline-filter-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Lọc theo từ khóa hoặc kỹ năng…")}
            aria-label={t("Lọc bản ghi thành quả")}
          />
          {query && (
            <button type="button" className="button quiet" onClick={() => setQuery("")}>
              {t("Xóa bộ lọc")}
            </button>
          )}
        </div>
      )}

      {records.length === 0 ? (
        <Empty title={t("Chưa có bản ghi thành quả nào")}>
          <p>{t("Ghi nhận thành quả đầu tiên ở biểu mẫu phía trên hoặc hoàn thành một cột mốc để xây dựng timeline.")}</p>
        </Empty>
      ) : visibleRecords.length === 0 ? (
        <Empty title={t("Không tìm thấy bản ghi phù hợp")}>
          <p>{t("Hãy thử từ khóa khác hoặc xóa bộ lọc.")}</p>
        </Empty>
      ) : (
        <ol className="stack compact">
          {visibleRecords.map((record) => {
            const isDeleting = pending && deletingId === record.id;
            return (
              <li key={record.id} id={`growth-${record.id}`} className="growth-timeline-card stack compact">
                <div className="section-heading-row">
                  <strong>{record.title}</strong>
                  <span className="tag neutral">{dueDateLabel(record.achievedOn, t.locale)}</span>
                </div>
                {record.job && (
                  <small className="muted">{t("Vị trí mục tiêu: ")}{record.job.title} · {record.job.company}
                  </small>
                )}
                {record.milestone && (
                  <small className="muted">{t("Cột mốc: ")}{record.milestone.title}
                    {t(record.milestone.successCriteria ? ` — Tiêu chí: ${record.milestone.successCriteria}` : "")}
                  </small>
                )}
                <p>{record.knowledge}</p>
                {record.skillsGained.length > 0 && (
                  <div className="tags">
                    {record.skillsGained.map((skill) => (
                      <span key={skill} className="tag green">
                        {t(skill)}
                      </span>
                    ))}
                  </div>
                )}
                {record.experienceGained && (
                  <p className="muted">
                    <strong>{t("Kinh nghiệm:")}</strong> {record.experienceGained}
                  </p>
                )}
                {record.projectsGained && (
                  <p className="muted">
                    <strong>{t("Sản phẩm / Dự án:")}</strong> {record.projectsGained}
                  </p>
                )}
                {(record.evidenceUrl || onDelete) && (
                  <div className="timeline-card-actions growth-evidence-row">
                    {record.evidenceUrl && (
                      <a
                        className="text-link actions fit"
                        href={record.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >{t("Minh chứng thực tế ")}<ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        className="timeline-delete-button"
                        disabled={isDeleting}
                        onClick={() => setPendingDelete({ id: record.id, title: record.title })}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        {t(isDeleting ? "Đang xóa…" : "Xóa")}
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {onDelete && (
        <ConfirmDialog
          open={Boolean(pendingDelete)}
          title="Xóa bản ghi thành quả?"
          description={
            pendingDelete
              ? `Bản ghi “${pendingDelete.title}” sẽ bị xóa khỏi timeline tiến bộ của bạn.`
              : ""
          }
          confirmLabel="Xóa bản ghi"
          pending={Boolean(deletingId)}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            if (!pendingDelete) return;
            const targetId = pendingDelete.id;
            setDeletingId(targetId);
            startTransition(async () => {
              await onDelete(targetId);
              setDeletingId(null);
              setPendingDelete(null);
            });
          }}
        />
      )}
    </section>
  );
}
