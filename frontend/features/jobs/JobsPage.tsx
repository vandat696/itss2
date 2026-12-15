import Link from "next/link";
import { ArrowUpRight, Clock3, Cloud, Compass, Cpu, Network, Plus, Search, Sparkle } from "lucide-react";
import { compareJob } from "@/backend/jobs/JobPostingActions";
import { categoryLabels, criterionLabels } from "./JobRequirementLabels";
import { readJobs } from "@/backend/jobs/JobPostingQueries";
import { jobTypes, jobLabels } from "@/shared/jobs/JobTypes";
import { JobForm } from "./JobPostingForm";
import { normalize } from "@/shared/matching/JobMatchingRules";
import { Back, Disclosure, Empty, Field, Heading } from "@/frontend/components/SharedUi";

import { SearchParams, singleValues } from "@/frontend/routing/SearchParams";

const filters = ["q", "major", "type", "skill", "time"] as const;
export default async function JobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [jobs, rawQuery] = await Promise.all([readJobs(), searchParams]);
  const query = singleValues(rawQuery, ["job", "view", ...filters]);
  const matches = (text: string, term: string | undefined) => normalize(text).includes(normalize(term ?? ""));
  const shown = jobs.filter((job) => matches(`${job.title} ${job.company} ${job.description} ${job.requirements.map(item => item.value).join(" ")}`, query.q)
    && matches(job.major, query.major) && (!query.type || query.type === job.type)
    && matches(job.requirements.filter((item) => item.kind === "SKILL").map((item) => item.value).join(" "), query.skill)
    && matches(job.schedule, query.time));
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
  const preview = jobs.find(job => job.id === query.view);
  if (preview) {
    const needsReview = preview.requirements.some(item => item.sourceText && (!item.reviewed || !preview.jdText.includes(item.sourceText)));
    return <div className="reading-width">
      <Back href={listHref}>Về danh sách việc làm</Back>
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
        ))}</ul> : <p>Thêm tiêu chí để tính mức độ phù hợp.</p>}
        <div className="actions">
          {needsReview || !preview.requirements.length
            ? <Link className="button primary" href={href(preview.id)}>Kiểm tra yêu cầu để so sánh</Link>
            : <form action={compareJob.bind(null, preview.id, preview.revision)}>
              <button className="button primary">{preview.confirmedAt ? "So sánh với hồ sơ" : "Xác nhận yêu cầu và so sánh với hồ sơ"}</button>
            </form>}
          <Link className="text-link" href={href(preview.id)}>Sửa JD</Link>
          <Link className="text-link" href={`/applications/new?job=${preview.id}`}>Theo dõi ứng tuyển</Link>
        </div>
      </article>
    </div>;
  }

  return <div className="board">
    {(query.job || query.view) && <p className="notice amber" role="status">Không tìm thấy tin này.</p>}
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
        <Disclosure label="Bộ lọc nâng cao" open={Boolean(query.major || query.skill || query.time)}>
          <div className="advanced-fields">
            <Field label="Chuyên ngành"><input name="major" defaultValue={query.major} /></Field>
            <Field label="Kỹ năng"><input name="skill" defaultValue={query.skill} /></Field>
            <Field label="Lịch làm việc"><input name="time" placeholder="Ví dụ Thứ 2" defaultValue={query.time} /></Field>
          </div>
        </Disclosure>
      </form>
    </header>
    <div className="board-title">
      <h2>{filter.size ? "Kết quả tìm kiếm" : "Việc làm mới nhất"} <span>{shown.length}</span></h2>
      {filter.size > 0 && <Link href="/" className="text-link">Xóa bộ lọc</Link>}
      <Link className="button secondary" href={href("new")}><Plus size={17} />Nhập JD</Link>
    </div>
    {shown.length ? <ul className="vacancies">{shown.map(job => {
      const Icon = job.id === "frontend-demo" ? Cloud : job.id === "automation-demo" ? Cpu : job.id === "ict-demo" ? Network : null;
      const skills = job.requirements.filter(item => item.kind === "SKILL").slice(0, 3);
      const params = new URLSearchParams(filter);
      params.set("view", job.id);
      return <li key={job.id}>
        <Link href={`/jobs?${params}`} className="listing">
          <div className="company-row">
            <span className="company-symbol">{Icon ? <Icon size={27} /> : job.company[0]}</span>
            <span>{job.company}</span>
            {job.sample && <small>Tin mẫu</small>}
          </div>
          <h3>{job.title}</h3>
          <div className="skill-row">
            <span>{jobLabels[job.type]}</span>
            {skills.map(skill => <span key={skill.id}>{skill.value}</span>)}
          </div>
          {job.schedule && <p><Clock3 size={16} />{job.schedule}</p>}
          <strong>Xem JD và so sánh <ArrowUpRight size={18} /></strong>
        </Link>
      </li>;
    })}</ul> : <Empty title="Không có tin phù hợp"><p>Thử đổi bộ lọc hoặc nhập JD bạn đang quan tâm.</p></Empty>}
  </div>;
}
