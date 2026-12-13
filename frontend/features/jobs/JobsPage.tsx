import Link from "next/link";
import { AlertTriangle, BriefcaseBusiness, CalendarCheck2, CalendarClock, ChevronRight, Plus, Search } from "lucide-react";
import { readJobs } from "@/backend/jobs/JobPostingQueries";
import { readProfile } from "@/backend/profile/ProfileData";
import { jobTypes, jobLabels } from "@/shared/jobs/JobTypes";
import { JobForm } from "./JobPostingForm";
import { normalize } from "@/shared/matching/JobMatchingRules";
import { rankJobRecommendations } from "@/shared/matching/JobRecommendation";
import type { JobRecommendationItem } from "@/shared/planb/PlanBTypes";
import { Back, Disclosure, Empty, Field, Heading, SectionTitle } from "@/frontend/components/SharedUi";
import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";

const filters = ["q", "major", "type", "skill", "time"] as const;

function RecommendationCard({ item, href }: { item: JobRecommendationItem; href: string }) {
  const scheduleStatus = item.scheduleReport.status;
  return (
    <li>
      <Link href={href} className="card job-card recommendation-card">
        <span className="tile-icon"><BriefcaseBusiness size={18} /></span>
        <div className="stack compact">
          <div className="recommendation-head">
            <div>
              <strong>{item.title}</strong>
              <p>{item.company} · {jobLabels[item.type]}</p>
            </div>
            <span className={`tag match-pill ${item.percent === null ? "amber" : item.percent >= 70 ? "green" : "lavender"}`}>
              {item.percent === null ? "Chưa xác định" : `Phù hợp ${item.percent}%`}
            </span>
          </div>
          <div className="tags">
            <span className="tag neutral">{item.sample ? "Tin mẫu" : "Tin đã nhập"}</span>
            {item.major && <span className="tag">{item.major}</span>}
            {scheduleStatus === "CONFLICT" && (
              <span className="tag danger schedule-pill">
                <AlertTriangle size={12} /> Xung đột lịch
              </span>
            )}
            {scheduleStatus === "NEEDS_CONFIRMATION" && (
              <span className="tag amber schedule-pill">
                <CalendarClock size={12} /> Lịch cần xác nhận
              </span>
            )}
            {scheduleStatus === "COMPATIBLE" && (
              <span className="tag green schedule-pill">
                <CalendarCheck2 size={12} /> Lịch tương thích
              </span>
            )}
          </div>
          <ul className="recommendation-reasons">
            {item.reasons.map((reason, index) => (
              <li key={index}>{reason}</li>
            ))}
          </ul>
          {scheduleStatus === "CONFLICT" && item.scheduleReport.conflicts[0] && (
            <small className="schedule-warning-inline">
              Cảnh báo lịch: {item.scheduleReport.conflicts[0].reason}
            </small>
          )}
        </div>
        <ChevronRight size={17} aria-hidden="true" />
      </Link>
    </li>
  );
}

export default async function JobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [jobs, profile, rawQuery] = await Promise.all([readJobs(), readProfile(), searchParams]);
  const query = singleValues(rawQuery, ["job", ...filters]);
  const matches = (text: string, term: string | undefined) => normalize(text).includes(normalize(term ?? ""));
  const shown = jobs.filter(
    (job) =>
      matches(`${job.title} ${job.company} ${job.description}`, query.q) &&
      matches(job.major, query.major) &&
      (!query.type || query.type === job.type) &&
      matches(
        job.requirements
          .filter((item) => item.kind === "SKILL")
          .map((item) => item.value)
          .join(" "),
        query.skill,
      ) &&
      matches(job.schedule, query.time),
  );
  const selected = jobs.find((job) => job.id === query.job);
  const filter = new URLSearchParams();
  for (const key of filters) if (query[key]) filter.set(key, query[key]);
  const href = (id: string) => `/jobs?${new URLSearchParams({ ...Object.fromEntries(filter), job: id })}`;
  const listHref = filter.size ? `/jobs?${filter}` : "/jobs";

  if (selected || query.job === "new") {
    return (
      <div className="jd-review-workspace" id="job-detail">
        <Back href={listHref}>Về danh sách tuyển dụng</Back>
        <Heading japanese="求人情報・応募条件" title={selected?.title ?? "Nhập tin tuyển dụng"}>
          {selected
            ? `${selected.company} · ${jobLabels[selected.type]}${selected.sample ? " · Tin mẫu" : ""}`
            : "Thêm một tin bạn muốn đối chiếu với hồ sơ."}
        </Heading>
        <JobForm key={selected?.id ?? "new"} job={selected ?? null} />
      </div>
    );
  }

  const recommendations = rankJobRecommendations(profile, shown);

  return (
    <>
      <Heading
        japanese="求人提案・応募条件"
        title="Gợi ý tin tuyển dụng"
        action={
          <Link className="button secondary" href={href("new")}>
            <Plus size={17} /> Nhập JD thủ công
          </Link>
        }
      >
        Danh sách cơ hội được xếp theo mức độ phù hợp tham khảo với hồ sơ của bạn. Bạn vẫn có thể tự do chọn bất kỳ JD nào để xem và đối chiếu chi tiết.
      </Heading>
      {query.job && <p className="notice amber" role="status">Không tìm thấy tin này.</p>}
      {!profile && (
        <div className="notice amber section-heading-row" role="status">
          <span>Bạn chưa lưu hồ sơ năng lực nên các tin tạm nằm ở nhóm “Chưa xác định” (không bị gán thành 0%).</span>
          <Link className="button secondary" href="/profile">Tạo hồ sơ để xem gợi ý %</Link>
        </div>
      )}
      <form className="card filters">
        <Field label="Tìm kiếm">
          <input name="q" placeholder="Vị trí hoặc doanh nghiệp" defaultValue={query.q} />
        </Field>
        <button className="button primary"><Search size={16} /> Lọc tin</button>
        <div className="filter-options">
          <Disclosure label="Bộ lọc nâng cao" open={Boolean(query.major || query.type || query.skill || query.time)}>
            <div className="two">
              <Field label="Chuyên ngành"><input name="major" defaultValue={query.major} /></Field>
              <Field label="Loại công việc">
                <select name="type" defaultValue={query.type ?? ""}>
                  <option value="">Tất cả</option>
                  {jobTypes.map((type) => (
                    <option key={type} value={type}>{jobLabels[type]}</option>
                  ))}
                </select>
              </Field>
              <Field label="Kỹ năng"><input name="skill" placeholder="Ví dụ React" defaultValue={query.skill} /></Field>
              <Field label="Lịch làm việc"><input name="time" placeholder="Ví dụ Thứ 2" defaultValue={query.time} /></Field>
            </div>
          </Disclosure>
        </div>
      </form>

      <section className="stack job-results">
        <div className="section-heading-row">
          <SectionTitle detail="Tỷ lệ % chỉ là mức khớp điều kiện tham khảo (không phải xác suất trúng tuyển). Cảnh báo xung đột lịch được hiển thị riêng.">
            Danh sách cơ hội · {shown.length}
          </SectionTitle>
          {filter.size > 0 && <Link href="/jobs" className="text-link">Xóa bộ lọc</Link>}
        </div>

        {shown.length === 0 ? (
          <Empty title="Không có tin phù hợp">
            <p>Thử đổi bộ lọc hoặc nhập JD bạn đang quan tâm.</p>
            <Link href={href("new")} className="text-link">Nhập JD</Link>
          </Empty>
        ) : (
          <div className="stack">
            {recommendations.ranked.length > 0 && (
              <div className="stack compact">
                <h3 className="group-subtitle">
                  Xếp theo mức độ phù hợp tham khảo ({recommendations.ranked.length})
                </h3>
                <ul className="job-grid">
                  {recommendations.ranked.map((item) => (
                    <RecommendationCard key={item.jobId} item={item} href={href(item.jobId)} />
                  ))}
                </ul>
              </div>
            )}

            {recommendations.undetermined.length > 0 && (
              <div className="stack compact" aria-label="Nhóm tin tuyển dụng chưa xác định mức độ phù hợp">
                <h3 className="group-subtitle">
                  Chưa xác định mức độ phù hợp — cần thêm dữ liệu ({recommendations.undetermined.length})
                </h3>
                <p className="muted">
                  Các tin này chưa đủ thông tin hồ sơ/tiêu chí để tính tỷ lệ (%) nên được tách riêng, không bị gán về 0%. Bạn vẫn có thể mở bất kỳ tin nào.
                </p>
                <ul className="job-grid">
                  {recommendations.undetermined.map((item) => (
                    <RecommendationCard key={item.jobId} item={item} href={href(item.jobId)} />
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
