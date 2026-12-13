import Link from "next/link";
import { BriefcaseBusiness, CalendarDays, ChevronRight, Link2, Plus, Search } from "lucide-react";
import { readProfile } from "@/backend/profile/ProfileData";
import { fitsProfileSchedule, scheduleSlots } from "@/backend/jobs/JobScheduleFilter";
import { readJobs } from "@/backend/jobs/JobPostingQueries";
import { jobTypes, jobLabels } from "@/shared/jobs/JobTypes";
import { JobForm } from "./JobPostingForm";
import { dayLabel, days, normalize } from "@/shared/matching/JobMatchingRules";
import { Back, Disclosure, Empty, Field, Heading, SectionTitle } from "@/frontend/components/SharedUi";

import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";

const filters = ["q", "major", "type", "skill", "time", "day", "available"] as const;
const searchKey = (value: string) => normalize(value).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
const matches = (text: string, term: string | undefined) => searchKey(text).includes(searchKey(term ?? ""));

export default async function JobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [jobs, rawQuery] = await Promise.all([readJobs(), searchParams]);
  const query = singleValues(rawQuery, ["job", ...filters]);
  const available = query.available === "1";
  const profile = available ? await readProfile() : null;
  const filterDay = days.find((day) => String(day) === query.day);
  const shown = jobs.filter((job) => matches(`${job.title} ${job.company} ${job.description}`, query.q)
    && matches(job.major, query.major) && (!query.type || query.type === job.type)
    && matches(job.requirements.filter((item) => item.kind === "SKILL").map((item) => item.value).join(" "), query.skill)
    && matches(job.schedule, query.time)
    && (!filterDay || scheduleSlots(job).some((slot) => slot.day === filterDay))
    && (!available || fitsProfileSchedule(job, profile)));
  const selected = jobs.find((job) => job.id === query.job);
  const filter = new URLSearchParams();
  for (const key of filters) if (query[key]) filter.set(key, query[key]);
  const href = (id: string) => `/jobs?${new URLSearchParams({ ...Object.fromEntries(filter), job: id })}`;
  const listHref = filter.size ? `/jobs?${filter}` : "/jobs";
  if (selected || query.job === "new") {
    return <div className="reading-width" id="job-detail">
      <Back href={listHref}>Về danh sách tuyển dụng</Back>
      <Heading japanese="求人情報・応募条件" title={selected?.title ?? "Nhập tin tuyển dụng"}>
        {selected ? `${selected.company} · ${jobLabels[selected.type]}${selected.sample ? " · Tin mẫu" : ""}` : "Thêm một tin bạn muốn đối chiếu với hồ sơ."}
      </Heading>
      <JobForm key={selected?.id ?? "new"} job={selected ?? null} />
    </div>;
  }
  return <>
    <Heading japanese="求人情報・応募条件" title="Tin tuyển dụng" action={<Link className="button secondary" href={href("new")}><Plus size={17} /> Nhập JD thủ công</Link>}>Chọn một tin để kiểm tra yêu cầu và đối chiếu với hồ sơ.</Heading>
    {query.job && <p className="notice amber" role="status">Không tìm thấy tin này.</p>}
    {available && !profile && <div className="notice amber">Hãy thêm lịch rảnh vào <Link href="/profile" className="text-link">hồ sơ</Link> để dùng bộ lọc này.</div>}
    <form className="card filters">
      <Field label="Tìm kiếm"><input name="q" placeholder="Vị trí hoặc doanh nghiệp" defaultValue={query.q} /></Field>
      <button className="button primary"><Search size={16} /> Lọc tin</button>
      <div className="filter-options">
        <Disclosure label="Bộ lọc nâng cao" open={Boolean(query.major || query.type || query.skill || query.time || filterDay || available)}>
          <div className="two">
            <Field label="Chuyên ngành"><input name="major" defaultValue={query.major} /></Field>
            <Field label="Loại công việc"><select name="type" defaultValue={query.type ?? ""}>
              <option value="">Tất cả</option>
              {jobTypes.map((type) => <option key={type} value={type}>{jobLabels[type]}</option>)}
            </select></Field>
            <Field label="Kỹ năng"><input name="skill" placeholder="Ví dụ React" defaultValue={query.skill} /></Field>
            <Field label="Từ khóa lịch làm việc"><input name="time" placeholder="Ví dụ: linh hoạt" defaultValue={query.time} /></Field>
            <Field label="Ngày có ca làm"><select name="day" defaultValue={filterDay ?? ""}>
              <option value="">Tất cả các ngày</option>
              {days.map((day) => <option key={day} value={day}>{dayLabel(day)}</option>)}
            </select></Field>
            <label className="inline-check">
              <input type="checkbox" name="available" value="1" defaultChecked={available} />
              <span><strong>Phù hợp lịch rảnh trong hồ sơ</strong><small>Chỉ hiện tin có điều kiện lịch bắt buộc đã rõ và bạn đáp ứng được.</small></span>
            </label>
          </div>
        </Disclosure>
      </div>
    </form>
    <section className="stack job-results">
      <div className="section-heading-row"><SectionTitle>Danh sách cơ hội · {shown.length}</SectionTitle>{filter.size > 0 && <Link href="/jobs" className="text-link">Xóa bộ lọc</Link>}</div>
      {shown.length ? <ul className="job-grid">{shown.map((job) => <li key={job.id}>
        <Link href={href(job.id)} className="card job-card">
          <span className="tile-icon"><BriefcaseBusiness size={18} /></span>
          <div className="job-card-content">
            <div className="tags"><span className="tag lavender">{jobLabels[job.type]}</span>{job.major && <span className="tag neutral">{job.major}</span>}</div>
            <strong>{job.title}</strong>
            <p>{job.company}</p>
            <span className="job-meta"><CalendarDays size={16} aria-hidden="true" />{job.schedule || "Lịch chưa rõ"}</span>
            <span className="job-meta"><Link2 size={16} aria-hidden="true" />{job.sample ? "Tin mẫu" : job.applyUrl ? "Có liên kết tuyển dụng gốc" : "JD nhập thủ công"}</span>
          </div>
          <ChevronRight size={17} aria-hidden="true" />
        </Link>
      </li>)}</ul> : <Empty title="Không có tin phù hợp"><p>Thử đổi bộ lọc hoặc nhập JD bạn đang quan tâm.</p><Link href={href("new")} className="text-link">Nhập JD</Link></Empty>}
    </section>
  </>;
}
