import Link from "next/link";
import {
  AlertTriangle,
  Clock3,
  Compass,
  Sparkle,
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Link2,
  Plus,
  Search,
} from "lucide-react";
import { compareJob } from "@/backend/jobs/JobPostingActions";
import { categoryLabels, criterionLabels } from "./JobRequirementLabels";
import { requireUser } from "@/backend/auth/Session";
import { readProfile } from "@/backend/profile/ProfileData";
import { fitsProfileSchedule, scheduleSlots } from "@/backend/jobs/JobScheduleFilter";
import { readJobs, type Job } from "@/backend/jobs/JobPostingQueries";
import { jobTypes, jobLabels } from "@/shared/jobs/JobTypes";
import { dayLabel, days, normalize } from "@/shared/matching/JobMatchingRules";
import { rankJobRecommendations } from "@/shared/matching/JobRecommendation";
import type { JobRecommendationItem } from "@/shared/career/CareerTypes";
import { Back, Disclosure, Empty, Field, Heading, SectionTitle } from "@/frontend/components/SharedUi";
import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";
import { JobForm } from "./JobPostingForm";

const filters = ["q", "major", "type", "skill", "time", "day", "available"] as const;
const searchKey = (value: string) => normalize(value).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
const matches = (text: string, term: string | undefined) => searchKey(text).includes(searchKey(term ?? ""));

function RecommendationCard({
  item,
  job,
  href,
}: {
  item: JobRecommendationItem;
  job: Job;
  href: string;
}) {
  const scheduleTone =
    item.scheduleReport.status === "CONFLICT"
      ? "amber"
      : item.scheduleReport.status === "COMPATIBLE"
        ? "green"
        : "neutral";
  const ScheduleIcon =
    item.scheduleReport.status === "CONFLICT"
      ? AlertTriangle
      : item.scheduleReport.status === "COMPATIBLE"
        ? CalendarCheck2
        : CalendarClock;
  const scheduleLabel =
    item.scheduleReport.status === "CONFLICT"
      ? "Cảnh báo lịch"
      : item.scheduleReport.status === "COMPATIBLE"
        ? "Hợp lịch"
        : "Cần xác nhận lịch";

  return (
    <li>
      <Link href={href} className="card job-card recommendation-card">
        <span className="tile-icon">
          <BriefcaseBusiness size={18} />
        </span>
        <div className="job-card-content">
          <div className="recommendation-head">
            <div className="tags">
              <span className="tag lavender">{jobLabels[job.type]}</span>
              {job.major && <span className="tag neutral">{job.major}</span>}
              <span className={`tag schedule-pill ${scheduleTone}`}>
                <ScheduleIcon size={13} aria-hidden="true" />
                {scheduleLabel}
              </span>
            </div>
            <span className={`tag match-pill ${item.percent === null ? "neutral" : item.percent >= 70 ? "green" : "lavender"}`}>
              {item.percent === null ? "Chưa xác định" : `${item.percent}% tham khảo`}
            </span>
          </div>
          <strong>{job.title}</strong>
          <p>{job.company}</p>
          <span className="job-meta">
            <CalendarDays size={16} aria-hidden="true" />
            {job.schedule || "Lịch chưa rõ"}
          </span>
          <span className="job-meta">
            <Link2 size={16} aria-hidden="true" />
            {job.sample ? "Tin mẫu" : job.sourceUrl || job.applyUrl ? "Có liên kết nguồn gốc" : "JD nhập thủ công"}
          </span>
          {item.reasons.length > 0 && (
            <ul className="recommendation-reasons">
              {item.reasons.slice(0, 2).map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
              {item.scheduleReport.status === "CONFLICT" && item.scheduleReport.conflicts[0] && (
                <li className="schedule-warning-inline">{item.scheduleReport.conflicts[0].reason}</li>
              )}
            </ul>
          )}
        </div>
        <ChevronRight size={17} aria-hidden="true" />
      </Link>
    </li>
  );
}

export default async function JobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [user, rawQuery] = await Promise.all([requireUser("/jobs"), searchParams]);
  const [jobs, profile] = await Promise.all([readJobs(user.id), readProfile(user.id)]);
  const query = singleValues(rawQuery, ["job", "view", ...filters]);
  const available = query.available === "1";
  const filterDay = days.find((day) => String(day) === query.day);
  const shown = jobs.filter(
    (job) =>
      matches(`${job.title} ${job.company} ${job.description} ${job.requirements.map((item) => item.value).join(" ")}`, query.q) &&
      matches(job.major, query.major) &&
      (!query.type || query.type === job.type) &&
      matches(
        job.requirements
          .filter((item) => item.kind === "SKILL")
          .map((item) => item.value)
          .join(" "),
        query.skill,
      ) &&
      matches(job.schedule, query.time) &&
      (!filterDay || scheduleSlots(job).some((slot) => slot.day === filterDay)) &&
      (!available || fitsProfileSchedule(job, profile)),
  );
  const selected = jobs.find((job) => job.id === query.job);
  const filter = new URLSearchParams();
  for (const key of filters) if (query[key]) filter.set(key, query[key]);
  const href = (id: string) => `/jobs?${new URLSearchParams({ ...Object.fromEntries(filter), job: id })}`;
  const previewHref = (id: string) => `/jobs?${new URLSearchParams({ ...Object.fromEntries(filter), view: id })}`;
  const listHref = filter.size ? `/jobs?${filter}` : "/jobs";

  if (query.job === "new" || (selected && !selected.sample && !selected.confirmedAt && selected.userId === user.id)) {
    return (
      <div className="jd-review-workspace" id="job-detail">
        <Back href={listHref}>Về danh sách tuyển dụng</Back>
        <Heading japanese="求人情報・応募条件" title={selected?.title ?? "Nhập JD để đối chiếu"}>
          {selected
            ? `${selected.company} · ${jobLabels[selected.type]}${selected.sample ? " · Tin mẫu" : ""}`
            : "Lưu riêng một JD bạn tìm được để so sánh với hồ sơ của mình."}
        </Heading>
        <JobForm key={selected?.id ?? "new"} job={selected ?? null} />
      </div>
    );
  }

  const preview = selected ?? jobs.find(job => job.id === query.view);
  if (preview) {
    const isDraft = !preview.sample && !preview.confirmedAt && preview.userId === user.id;
    const needsReview = isDraft && preview.requirements.some(item => item.sourceText && (!item.reviewed || !preview.jdText.includes(item.sourceText)));
    return <div className="reading-width">
        <Back href={listHref}>Về danh sách tuyển dụng</Back>
      <article className="card stack vacancy">
        <small>{preview.company} · {jobLabels[preview.type]}{preview.sample && " · Tin mẫu"}</small>
        <h1>{preview.title}</h1>
        {preview.schedule && <p className="actions"><Clock3 size={17} />{preview.schedule}</p>}
        {preview.description && <p>{preview.description}</p>}
        {preview.jdText && <Disclosure label="Nội dung JD gốc" open={!preview.description}><p>{preview.jdText}</p></Disclosure>}
        {preview.major && <p><strong>Chuyên ngành</strong> · {preview.major}</p>}
        {preview.experience && <p><strong>Kinh nghiệm</strong> · {preview.experience}</p>}
        <h2>Yêu cầu công việc</h2>
        {preview.requirements.length ? <ul>{preview.requirements.map(item => (
          <li key={item.id}>
            <span>{criterionLabels[item.kind]} · {item.value}{item.kind === "EXPERIENCE" && " tháng"}</span>
            <small>{categoryLabels[item.type]}</small>
          </li>
        ))}</ul> : <p>JD này chưa có tiêu chí để tính mức độ phù hợp.</p>}
        <div className="actions">
          {needsReview || (isDraft && !preview.requirements.length)
            ? <Link className="button primary" href={href(preview.id)}>Kiểm tra yêu cầu để so sánh</Link>
            : <form action={compareJob.bind(null, preview.id, preview.revision)}>
              <button className="button primary">{isDraft ? "Xác nhận yêu cầu và so sánh với hồ sơ" : "So sánh với hồ sơ"}</button>
            </form>}
          {isDraft && <Link className="text-link" href={href(preview.id)}>Sửa bản nháp</Link>}
        </div>
      </article>
    </div>;
  }

  const jobMap = new Map(shown.map((job) => [job.id, job]));
  const recommendations = rankJobRecommendations(
    profile
      ? {
          skills: profile.skills,
          major: profile.major,
          months: profile.months,
          availability: profile.availability,
          classSchedule: profile.classSchedule,
          weeklySessions: profile.weeklySessions,
        }
      : null,
    shown,
  );

  return (
    <>
      <header className="job-banner">
        <div className="orbit" aria-hidden="true"><Compass strokeWidth={1.3} /><Sparkle /><Sparkle /></div>
        <h1>Tìm việc phù hợp với bạn</h1>
        <form className="job-search" key={filter.toString()}>
          <div className="search-line">
            <Search size={21} />
            <input aria-label="Tìm kiếm" type="search" name="q" placeholder="Vị trí, công ty hoặc kỹ năng" defaultValue={query.q} />
            <select aria-label="Loại công việc" name="type" defaultValue={query.type ?? ""}>
              <option value="">Tất cả loại việc</option>
              {jobTypes.map(type => <option key={type} value={type}>{jobLabels[type]}</option>)}
            </select>
            <button className="button primary">Tìm kiếm</button>
          </div>
          <Disclosure label="Bộ lọc nâng cao" open={Boolean(query.major || query.skill || query.time || query.day || available)}>
            <div className="advanced-fields">
              <Field label="Chuyên ngành"><input name="major" defaultValue={query.major} /></Field>
              <Field label="Kỹ năng"><input name="skill" defaultValue={query.skill} /></Field>
              <Field label="Lịch làm việc"><input name="time" placeholder="Ví dụ Thứ 2" defaultValue={query.time} /></Field>
              <Field label="Ngày có ca làm">
                <select name="day" defaultValue={filterDay ?? ""}>
                  <option value="">Tất cả các ngày</option>
                  {days.map((day) => (
                    <option key={day} value={day}>
                      {dayLabel(day)}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="inline-check">
                <input type="checkbox" name="available" value="1" defaultChecked={available} />
                <span>
                  <strong>Phù hợp lịch rảnh trong hồ sơ</strong>
                  <small>Chỉ hiện tin có điều kiện lịch bắt buộc đã rõ và bạn đáp ứng được.</small>
                </span>
              </label>
            </div>
          </Disclosure>
        </form>
      </header>
      {(query.job || query.view) && (
        <p className="notice amber" role="status">
          Không tìm thấy tin này.
        </p>
      )}
      {available && !profile && (
        <div className="notice amber">
          Hãy thêm lịch rảnh vào{" "}
          <Link href="/profile" className="text-link">
            hồ sơ
          </Link>{" "}
          để dùng bộ lọc này.
        </div>
      )}
      <section className="stack job-results">
        <div className="section-heading-row">
          <SectionTitle>Danh sách cơ hội · {shown.length}</SectionTitle>
          <Link className="button secondary" href={href("new")}><Plus size={17} /> Nhập JD</Link>
          {filter.size > 0 && (
            <Link href="/jobs" className="text-link">
              Xóa bộ lọc
            </Link>
          )}
        </div>

        {shown.length === 0 ? (
          <Empty title="Không có tin phù hợp">
            <p>Thử đổi bộ lọc hoặc nhập JD bạn đang quan tâm.</p>
          </Empty>
        ) : (
          <div className="stack">
            {recommendations.ranked.length > 0 && (
              <div className="stack compact">
                <h3 className="group-subtitle">
                  Xếp hạng theo độ phù hợp tham khảo ({recommendations.ranked.length})
                </h3>
                <ul className="job-grid">
                  {recommendations.ranked.map((item) => {
                    const job = jobMap.get(item.jobId);
                    return job ? (
                      <RecommendationCard key={item.jobId} item={item} job={job} href={previewHref(item.jobId)} />
                    ) : null;
                  })}
                </ul>
              </div>
            )}

            {recommendations.undetermined.length > 0 && (
              <div className="stack compact">
                <h3 className="group-subtitle">
                  Chưa đủ dữ liệu để tính tỷ lệ ({recommendations.undetermined.length})
                </h3>
                <p className="muted">
                  Các tin này được tách riêng khỏi danh sách xếp hạng thay vì gán thành 0%. Bạn vẫn có thể mở xem và đối
                  chiếu bình thường.
                </p>
                <ul className="job-grid">
                  {recommendations.undetermined.map((item) => {
                    const job = jobMap.get(item.jobId);
                    return job ? (
                      <RecommendationCard key={item.jobId} item={item} job={job} href={previewHref(item.jobId)} />
                    ) : null;
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
