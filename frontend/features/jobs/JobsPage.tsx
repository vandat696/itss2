import { useT } from "@/frontend/i18n/useT";
import { getT } from "@/backend/i18n/getT";
import Link from "next/link";
import { Fragment } from "react";
import {
  AlertTriangle,
  Compass,
  Sparkle,
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Link2,
  MapPin,
  Search,
} from "lucide-react";
import { compareJob } from "@/backend/jobs/JobPostingActions";
import { JobDetails } from "./JobDetails";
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
const jobsPerPage = 12;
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
  const t = useT();
  const scheduleConflict = item.scheduleReport.status === "CONFLICT";
  const compatibleSchedule = item.scheduleReport.status === "COMPATIBLE";
  const source = job.externalSource ?? (job.sample ? "Tin mẫu" : null);

  const hasScore = item.percent !== null;
  const scoreTier =
    item.percent === null
      ? ""
      : item.percent >= 75
        ? "score-high"
        : item.percent >= 50
          ? "score-mid"
          : "score-low";

  return (
    <li className={`card job-card recommendation-card${hasScore ? " has-score" : ""}`}>
      <span className="tile-icon" aria-hidden="true">
        <BriefcaseBusiness size={18} />
      </span>
      <div className="job-card-content">
        <Link href={href} className="job-card-title">{job.sample ? t(job.title) : job.title}</Link>
        <div className="job-meta">
          <span>{job.company}</span>
          {job.externalLocation && <span><MapPin size={14} aria-hidden="true" /> {job.externalLocation}</span>}
          {job.schedule && <span><CalendarDays size={14} aria-hidden="true" /> {job.sample ? t(job.schedule) : job.schedule}</span>}
          {source && <span><Link2 size={14} aria-hidden="true" /> {t(source)}</span>}
        </div>
      </div>
      <div className="tags job-card-tags">
        <span className="tag lavender">{t(jobLabels[job.type])}</span>
        {job.major && <span className="tag neutral">{t(job.major)}</span>}
        {scheduleConflict && <span className="tag amber schedule-pill"><AlertTriangle size={13} aria-hidden="true" />{t(" Cảnh báo lịch")}</span>}
        {compatibleSchedule && <span className="tag green schedule-pill"><CalendarCheck2 size={13} aria-hidden="true" />{t(" Hợp lịch")}</span>}
      </div>
      {hasScore && (
        <div
          className={`job-score-badge ${scoreTier}`}
          aria-label={t(`${item.percent}% tham khảo`)}
          title={t(`${item.percent}% tham khảo`)}
        >
          <strong className="job-score-value">{item.percent}%</strong>
          <span className="job-score-label">{t("Độ phù hợp")}</span>
        </div>
      )}
      {(job.confirmedAt || job.sample) && <form className="job-card-match" action={compareJob.bind(null, job.id, job.revision)}>
        <button className="button secondary" aria-label={t(`Đối chiếu JD: ${job.sample ? t(job.title) : job.title}`)}>
          <ClipboardCheck size={16} aria-hidden="true" />{t("Đối chiếu JD")}
        </button>
      </form>}
    </li>
  );
}

export default async function JobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getT();
  const [user, rawQuery] = await Promise.all([requireUser("/jobs"), searchParams]);
  const [jobs, profile] = await Promise.all([readJobs(user.id), readProfile(user.id)]);
  const query = singleValues(rawQuery, ["job", "view", "page", ...filters]);
  const available = query.available === "1";
  const filterDay = days.find((day) => String(day) === query.day);
  const shown = jobs.filter(
    (job) =>
      job.externalListed &&
      matches(`${job.title} ${job.sample ? t(job.title) : ""} ${job.company} ${job.externalLocation ?? ""} ${job.description} ${job.externalQualifications ?? ""} ${job.externalSkills.join(" ")} ${job.requirements.map((item) => item.value).join(" ")}`, query.q) &&
      matches(`${job.major} ${t(job.major)}`, query.major) &&
      (!query.type || query.type === job.type) &&
      matches(
        [...job.externalSkills, ...job.requirements
          .filter((item) => item.kind === "SKILL")
          .map((item) => item.value)]
          .join(" "),
        query.skill,
      ) &&
      matches(job.sample ? `${job.schedule} ${t(job.schedule)}` : job.schedule, query.time) &&
      (!filterDay || scheduleSlots(job).some((slot) => slot.day === filterDay)) &&
      (!available || fitsProfileSchedule(job, profile)),
  );
  const selected = jobs.find((job) => job.id === query.job);
  const filter = new URLSearchParams();
  for (const key of filters) if (query[key]) filter.set(key, query[key]);
  const pageCount = Math.max(1, Math.ceil(shown.length / jobsPerPage));
  const requestedPage = /^[1-9]\d*$/.test(query.page ?? "") ? Number(query.page) : 1;
  const page = Math.min(requestedPage, pageCount);
  const pageParams = (number: number) => {
    const params = new URLSearchParams(filter);
    if (number > 1) params.set("page", String(number));
    return params;
  };
  const pageHref = (number: number) => {
    const params = pageParams(number);
    return params.size ? `/jobs?${params}` : "/jobs";
  };
  const detailHref = (key: "job" | "view", id: string) => {
    const params = pageParams(page);
    params.set(key, id);
    return `/jobs?${params}`;
  };
  const href = (id: string) => detailHref("job", id);
  const previewHref = (id: string) => detailHref("view", id);
  const listHref = pageHref(page);

  if (query.job === "new" || (selected && !selected.sample && !selected.confirmedAt && selected.userId === user.id)) {
    return (
      <div className="jd-review-workspace" id="job-detail">
        <Back href={listHref}>{t("Về danh sách tuyển dụng")}</Back>
        <Heading title={t(selected?.title ?? "Nhập JD để đối chiếu")}>
          {selected
            ? `${selected.company} · ${t(jobLabels[selected.type])}${selected.sample ? ` · ${t("Tin mẫu")}` : ""}`
            : t("Lưu riêng một JD bạn tìm được để so sánh với hồ sơ của mình.")}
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
        <Back href={listHref}>{t("Về danh sách tuyển dụng")}</Back>
      <article className="card stack vacancy">
        <JobDetails job={preview} action={<div className="actions">
          {needsReview || (isDraft && !preview.requirements.length)
            ? <Link className="button primary" href={href(preview.id)}>{t("Kiểm tra yêu cầu để so sánh")}</Link>
            : <form action={compareJob.bind(null, preview.id, preview.revision)}>
              <button className="button primary"><ClipboardCheck size={17} aria-hidden="true" />{t(isDraft ? "Xác nhận yêu cầu và so sánh với hồ sơ" : "Đối chiếu JD với hồ sơ")}</button>
            </form>}
          {isDraft && <Link className="text-link" href={href(preview.id)}>{t("Sửa bản nháp")}</Link>}
        </div>} />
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
  const start = (page - 1) * jobsPerPage;
  const end = start + jobsPerPage;
  const ranked = recommendations.ranked.slice(start, end);
  const undetermined = recommendations.undetermined.slice(
    Math.max(0, start - recommendations.ranked.length),
    Math.max(0, end - recommendations.ranked.length),
  );
  const pageNumbers = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter(number => number >= 1 && number <= pageCount)
    .sort((a, b) => a - b);

  return (
    <>
      <header className="job-banner">
        <div className="orbit" aria-hidden="true"><Compass strokeWidth={1.3} /><Sparkle /><Sparkle /></div>
        <h1>{t("Tìm việc phù hợp với bạn")}</h1>
        <form className="job-search" action="/jobs" key={filter.toString()}>
          <div className="search-line">
            <Search size={21} />
            <input aria-label={t("Tìm kiếm")} type="search" name="q" placeholder={t("Vị trí, công ty hoặc kỹ năng")} defaultValue={query.q} />
            <select aria-label={t("Loại công việc")} name="type" defaultValue={query.type ?? ""}>
              <option value="">{t("Tất cả loại việc")}</option>
              {jobTypes.map(type => <option key={type} value={type}>{t(jobLabels[type])}</option>)}
            </select>
            <button className="button primary">{t("Tìm kiếm")}</button>
          </div>
          <Disclosure label={t("Bộ lọc nâng cao")} open={Boolean(query.major || query.skill || query.time || query.day || available)}>
            <div className="advanced-fields">
              <Field label={t("Chuyên ngành")}><input name="major" defaultValue={query.major} /></Field>
              <Field label={t("Kỹ năng")}><input name="skill" defaultValue={query.skill} /></Field>
              <Field label={t("Lịch làm việc")}><input name="time" placeholder={t("Ví dụ Thứ 2")} defaultValue={query.time} /></Field>
              <Field label={t("Ngày có ca làm")}>
                <select name="day" defaultValue={filterDay ?? ""}>
                  <option value="">{t("Tất cả các ngày")}</option>
                  {days.map((day) => (
                    <option key={day} value={day}>
                      {t(dayLabel(day))}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="inline-check">
                <input type="checkbox" name="available" value="1" defaultChecked={available} />
                <span>
                  <strong>{t("Phù hợp lịch rảnh trong hồ sơ")}</strong>
                  <small>{t("Chỉ hiện tin có điều kiện lịch bắt buộc đã rõ và bạn đáp ứng được.")}</small>
                </span>
              </label>
            </div>
          </Disclosure>
        </form>
      </header>
      {(query.job || query.view) && (
        <p className="notice amber" role="status">{t("Không tìm thấy tin này.")}</p>
      )}
      {available && !profile && (
        <div className="notice amber">{t("Hãy thêm lịch rảnh vào")}{" "}
          <Link href="/profile" className="text-link">{t("hồ sơ")}</Link>{" "}{t("để dùng bộ lọc này.")}</div>
      )}
      <section className="stack job-results" id="job-results">
        <div className="section-heading-row">
          <SectionTitle>{t("Danh sách cơ hội · ")}{shown.length}</SectionTitle>
          {filter.size > 0 && (
            <Link href="/jobs" className="text-link">{t("Xóa bộ lọc")}</Link>
          )}
        </div>

        {shown.length === 0 ? (
          <Empty title={t("Không có tin phù hợp")}>
            <p>{t("Thử đổi từ khóa hoặc bộ lọc.")}</p>
          </Empty>
        ) : (
          <div className="stack">
            {ranked.length > 0 && (
              <div className="stack compact">
                <h3 className="group-subtitle">{t("Xếp hạng theo độ phù hợp tham khảo (")}{recommendations.ranked.length})
                </h3>
                <ul className="job-grid">
                  {ranked.map((item) => {
                    const job = jobMap.get(item.jobId);
                    return job ? (
                      <RecommendationCard key={item.jobId} item={item} job={job} href={previewHref(item.jobId)} />
                    ) : null;
                  })}
                </ul>
              </div>
            )}

            {undetermined.length > 0 && (
              <ul className="job-grid">
                {undetermined.map((item) => {
                  const job = jobMap.get(item.jobId);
                  return job ? (
                    <RecommendationCard key={item.jobId} item={item} job={job} href={previewHref(item.jobId)} />
                  ) : null;
                })}
              </ul>
            )}
          </div>
        )}
        {pageCount > 1 && (
          <nav className="job-pagination" aria-label={t("Phân trang việc làm")}>
            {page > 1 && <Link className="button secondary" href={`${pageHref(page - 1)}#job-results`} rel="prev" aria-label={t("Trang trước")}>
              <ChevronLeft size={18} aria-hidden="true" />
            </Link>}
            {pageNumbers.map((number, index) => (
              <Fragment key={number}>
                {index > 0 && number > pageNumbers[index - 1] + 1 && <span aria-hidden="true">…</span>}
                {number === page
                  ? <span className="button primary" aria-current="page">{number}</span>
                  : <Link className="button secondary" href={`${pageHref(number)}#job-results`} aria-label={t(`Trang ${number}`)}>{number}</Link>}
              </Fragment>
            ))}
            {page < pageCount && <Link className="button secondary" href={`${pageHref(page + 1)}#job-results`} rel="next" aria-label="Trang sau">
              <ChevronRight size={18} aria-hidden="true" />
            </Link>}
          </nav>
        )}
      </section>
    </>
  );
}
