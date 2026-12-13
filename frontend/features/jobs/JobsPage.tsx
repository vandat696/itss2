import Link from "next/link";
import { BriefcaseBusiness, ChevronRight, Plus, Search } from "lucide-react";
import { readJobs } from "@/backend/jobs/JobPostingQueries";
import { jobTypes, jobLabels } from "@/shared/jobs/JobTypes";
import { JobForm } from "./JobPostingForm";
import { normalize } from "@/shared/matching/JobMatchingRules";
import { Back, Disclosure, Empty, Field, Heading, SectionTitle } from "@/frontend/components/SharedUi";

import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";

const filters = ["q", "major", "type", "skill", "time"] as const;
export default async function JobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [jobs, rawQuery] = await Promise.all([readJobs(), searchParams]);
  const query = singleValues(rawQuery, ["job", ...filters]);
  const matches = (text: string, term: string | undefined) => normalize(text).includes(normalize(term ?? ""));
  const shown = jobs.filter((job) => matches(`${job.title} ${job.company} ${job.description}`, query.q)
    && matches(job.major, query.major) && (!query.type || query.type === job.type)
    && matches(job.requirements.filter((item) => item.kind === "SKILL").map((item) => item.value).join(" "), query.skill)
    && matches(job.schedule, query.time));
  const selected = jobs.find((job) => job.id === query.job);
  const filter = new URLSearchParams();
  for (const key of filters) if (query[key]) filter.set(key, query[key]);
  const href = (id: string) => `/jobs?${new URLSearchParams({ ...Object.fromEntries(filter), job: id })}`;
  const listHref = filter.size ? `/jobs?${filter}` : "/jobs";
  if (selected || query.job === "new") {
    return <div className="jd-review-workspace" id="job-detail">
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
    <form className="card filters">
      <Field label="Tìm kiếm"><input name="q" placeholder="Vị trí hoặc doanh nghiệp" defaultValue={query.q} /></Field>
      <button className="button primary"><Search size={16} /> Lọc tin</button>
      <div className="filter-options">
        <Disclosure label="Bộ lọc nâng cao" open={Boolean(query.major || query.type || query.skill || query.time)}>
          <div className="two">
            <Field label="Chuyên ngành"><input name="major" defaultValue={query.major} /></Field>
            <Field label="Loại công việc"><select name="type" defaultValue={query.type ?? ""}>
              <option value="">Tất cả</option>
              {jobTypes.map((type) => <option key={type} value={type}>{jobLabels[type]}</option>)}
            </select></Field>
            <Field label="Kỹ năng"><input name="skill" placeholder="Ví dụ React" defaultValue={query.skill} /></Field>
            <Field label="Lịch làm việc"><input name="time" placeholder="Ví dụ Thứ 2" defaultValue={query.time} /></Field>
          </div>
        </Disclosure>
      </div>
    </form>
    <section className="stack job-results">
      <div className="section-heading-row"><SectionTitle>Danh sách cơ hội · {shown.length}</SectionTitle>{filter.size > 0 && <Link href="/jobs" className="text-link">Xóa bộ lọc</Link>}</div>
      {shown.length ? <ul className="job-grid">{shown.map((job) => <li key={job.id}>
        <Link href={href(job.id)} className="card job-card">
          <span className="tile-icon"><BriefcaseBusiness size={18} /></span>
          <div><strong>{job.title}</strong><p>{job.company} · {jobLabels[job.type]}</p><div className="tags"><span className="tag neutral">{job.sample ? "Tin mẫu" : "Tin đã nhập"}</span>{job.major && <span className="tag">{job.major}</span>}</div></div>
          <ChevronRight size={17} aria-hidden="true" />
        </Link>
      </li>)}</ul> : <Empty title="Không có tin phù hợp"><p>Thử đổi bộ lọc hoặc nhập JD bạn đang quan tâm.</p><Link href={href("new")} className="text-link">Nhập JD</Link></Empty>}
    </section>
  </>;
}
