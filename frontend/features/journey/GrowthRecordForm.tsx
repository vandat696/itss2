"use client";

import { useT } from "@/frontend/i18n/useT";
import { PlusCircle } from "lucide-react";
import { saveGrowthRecord } from "@/backend/journey/GrowthRecordActions";
import { ActionForm } from "@/frontend/components/ActionForm";
import { Field, SectionTitle } from "@/frontend/components/SharedUi";
import { calendarToday } from "@/shared/milestones/MilestoneRules";

type MilestoneOption = { id: string; title: string };
type JobOption = { id: string; title: string; company: string };

export function GrowthRecordForm({
  milestones,
  jobs,
}: {
  milestones: MilestoneOption[];
  jobs: JobOption[];
}) {
  const t = useT();
  const today = calendarToday();

  return (
    <section className="card stack" id="record-growth" aria-label={t("Ghi nhận thành quả phát triển")}>
      <div className="aside-note">
        <span className="tile-icon lavender">
          <PlusCircle size={19} aria-hidden="true" />
        </span>
        <div>
          <SectionTitle detail={t("Ghi lại kiến thức, kỹ năng, dự án đã làm và đường dẫn minh chứng (GitHub, bài viết, sản phẩm) theo ngày thực hiện.")}>{t("Ghi nhận thành quả mới")}</SectionTitle>
        </div>
      </div>

      <ActionForm action={saveGrowthRecord}>
        {(pending) => (
          <div className="stack compact">
            <div className="two">
              <Field label={t("Tiêu đề thành quả")}>
                <input
                  name="title"
                  required
                  maxLength={160}
                  placeholder={t("Ví dụ: Hoàn thành mini-project React quản lý lịch học")}
                />
              </Field>
              <Field label={t("Ngày thực hiện")}>
                <input name="achievedOn" type="date" defaultValue={today} required />
              </Field>
            </div>

            <Field label={t("Kiến thức đã học được")}>
              <textarea
                name="knowledge"
                rows={2}
                required
                placeholder={t("Tóm tắt 2–3 điểm cốt lõi bạn đã nắm vững sau khi thực hành…")}
              />
            </Field>

            <div className="two">
              <Field label={t("Kỹ năng rèn luyện được")} help={t("Phân cách bằng dấu phẩy; được chuẩn hóa theo từ điển.")}>
                <input name="skillsGained" placeholder={t("Ví dụ: React, TypeScript, REST API")} />
              </Field>
              <Field label={t("URL minh chứng (tùy chọn)")} help={t("Link GitHub, demo, portfolio hoặc ghi chú.")}>
                <input name="evidenceUrl" type="url" placeholder="https://github.com/…" />
              </Field>
            </div>

            <div className="two">
              <Field label={t("Kinh nghiệm rút ra (tùy chọn)")}>
                <input name="experienceGained" placeholder={t("Ví dụ: Biết cách debug state và viết unit test")} />
              </Field>
              <Field label={t("Kết quả dự án / sản phẩm (tùy chọn)")}>
                <input name="projectsGained" placeholder={t("Ví dụ: Đóng gói 3 màn hình responsive")} />
              </Field>
            </div>

            <div className="two">
              <Field label={t("Liên kết cột mốc (tùy chọn)")}>
                <select name="milestoneId" defaultValue="">
                  <option value="">{t("Không gắn cột mốc cụ thể")}</option>
                  {milestones.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("Liên kết tin tuyển dụng (tùy chọn)")}>
                <select name="jobId" defaultValue="">
                  <option value="">{t("Không gắn tin tuyển dụng")}</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} · {job.company}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="actions">
              <button className="button primary" disabled={pending}>
                {t(pending ? "Đang lưu thành quả…" : "Lưu vào Timeline phát triển")}
              </button>
            </div>
          </div>
        )}
      </ActionForm>
    </section>
  );
}
