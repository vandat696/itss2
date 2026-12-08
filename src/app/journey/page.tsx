import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { readJourney } from "@/modules/journey/data";
import { calendarToday, deadlineState, dueDateLabel, milestoneLabels } from "@/modules/milestones/domain";
import { dateLabel, Disclosure, Empty, Heading, RowLink, SectionTitle } from "@/shared/ui";
import { SearchParams, singleValues } from "@/shared/query";
import { statusLabels, statusTones } from "@/modules/applications/domain";

export const dynamic = "force-dynamic";
export default async function JourneyPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const data = await readJourney();
  const query = singleValues(await searchParams, ["status"]);
  const tabs = [{ value: "all", label: "Tất cả" }, { value: "open", label: "Đang mở" }, { value: "overdue", label: "Quá hạn" }, { value: "completed", label: "Hoàn thành" }];
  const active = tabs.some((tab) => tab.value === query.status) ? query.status : "all";
  const today = calendarToday();
  const filtered = data.milestones.filter((item) => active === "all" || (active === "open" ? item.status === "OPEN" : deadlineState(item, today) === active));
  const milestones = [...filtered].sort((a, b) => Number(a.status === "COMPLETED") - Number(b.status === "COMPLETED") || (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31"));
  const stats = [
    { label: "Kỹ năng bổ sung", value: data.added },
    { label: "Tin đã đánh giá", value: data.assessed },
    { label: "Cơ hội đã lưu", value: data.saved },
    { label: "Lần cập nhật CV", value: data.cvUpdates },
  ];
  const next = !data.profile
    ? { text: "Thêm kỹ năng và kinh nghiệm để Michii có dữ liệu đối chiếu.", href: "/profile", label: "Tạo hồ sơ năng lực" }
    : !data.assessed
      ? { text: "Chọn một tin để xem hồ sơ của bạn đáp ứng những yêu cầu nào.", href: "/jobs", label: "Khám phá tuyển dụng" }
      : null;
  return <>
    <Heading japanese="就職活動の歩み" title="Hành trình tìm việc" action={data.profile && <Link className="button quiet" href="/profile">Cập nhật hồ sơ</Link>}>Theo dõi cột mốc và xem lại các tin bạn đã đối chiếu.</Heading>
    {next && <section className="card next-step">
      <div><h2>Bước tiếp theo</h2><p>{next.text}</p></div>
      <Link className="button primary" href={next.href}>{next.label}<ArrowRight size={17} /></Link>
    </section>}
    <div className="journey-grid">
      <div className="stack">
        <section className="card stack">
          <div className="section-heading-row">
            <SectionTitle detail={data.milestones.length ? `${data.completed} / ${data.milestones.length} cột mốc đã hoàn thành` : undefined}>Cột mốc của bạn</SectionTitle>
            <Link className={`button ${next ? "secondary" : "primary"}`} href="/milestones/new"><Plus size={17} /> Tạo cột mốc</Link>
          </div>
          {data.milestones.length > 0 && <>
            <progress className="progress" aria-label="Tiến độ cột mốc" value={data.progress} max={100} />
            <nav className="milestone-tabs" aria-label="Lọc cột mốc">{tabs.map((tab) => <Link key={tab.value} href={tab.value === "all" ? "/journey#milestone-list" : `/journey?status=${tab.value}#milestone-list`} aria-current={active === tab.value ? "page" : undefined}>{tab.label}</Link>)}</nav>
          </>}
          <div id="milestone-list" className="stack compact">
          {!data.milestones.length && <Empty title="Chưa có cột mốc">Ví dụ, bạn có thể đặt mục tiêu bổ sung một dự án vào CV.</Empty>}
          {data.milestones.length > 0 && !milestones.length && <Empty title="Không có cột mốc trong nhóm này"><Link href="/journey#milestone-list" className="text-link">Xem tất cả cột mốc</Link></Empty>}
          {milestones.map((item) => {
            const state = deadlineState(item, today);
            return <RowLink key={item.id} href={`/milestones/${item.id}`} title={item.title} detail={`${milestoneLabels[item.type]} · ${item.dueDate ? `Hạn ${dueDateLabel(item.dueDate)}` : dateLabel(item.completedAt ?? item.createdAt)}`} badge={<span className={`tag ${state === "completed" ? "green" : state === "overdue" ? "danger" : state === "today" ? "amber" : "neutral"}`}>{state === "completed" ? "Hoàn thành" : state === "overdue" ? "Quá hạn" : state === "today" ? "Đến hạn hôm nay" : "Đang mở"}</span>} />;
          })}
          </div>
        </section>
        {data.assessedJobs.length > 0 && <section className="card stack"><SectionTitle>Cơ hội đã xem</SectionTitle>
          {data.assessedJobs.map((job) => <div key={job.id} className="stack compact">
            <div><strong>{job.title}</strong><p className="muted">{job.company}{job.saved ? " · Đã lưu" : ""}</p></div>
            {job.assessments.map((assessment) => <RowLink key={assessment.id} href={`/jobs/${job.id}/match?assessment=${assessment.id}`} title={assessment.percent === null ? "Chưa đủ thông tin" : `Phù hợp ${assessment.percent}%`} detail={dateLabel(assessment.createdAt)} />)}
          </div>)}
        </section>}
      </div>
<<<<<<< HEAD
      {(data.profile || data.timeline.length > 0 || data.assessed > 0) && <aside className="card stack">
        <SectionTitle>Nhật ký tiến bộ</SectionTitle>
        {data.timeline.length > 0 && <ol className="timeline">{data.timeline.map((event) => <li key={event.id}><time dateTime={event.createdAt.toISOString()}>{dateLabel(event.createdAt)}</time><strong>{event.title}</strong><p>{event.detail}</p></li>)}</ol>}
        <Disclosure label="Xem thống kê">
          <dl className="metrics">{stats.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          {data.initial && <div className="stack compact">
            <strong>Điểm xuất phát</strong>
            <p className="muted">{dateLabel(data.initial.createdAt)} · {data.initial.detail}</p>
            {data.initialSkills.length > 0 && <p className="muted">Kỹ năng ban đầu · {data.initialSkills.join(", ")}</p>}
          </div>}
        </Disclosure>
      </aside>}
=======
      <aside className="stack">
        <section className="card stack"><SectionTitle detail="Các đơn vừa cập nhật, để bạn tiếp tục từ nơi đã dừng.">Ứng tuyển gần đây</SectionTitle>{data.applications.length ? data.applications.map((item) => <RowLink key={item.id} href={`/applications/${item.id}`} title={item.title} detail={item.company} badge={<span className={`tag ${statusTones[item.status]}`}>{statusLabels[item.status]}</span>} />) : <p className="muted">Ghi nhận những đơn đã nộp để theo dõi phản hồi và lịch phỏng vấn.</p>}<Link className="text-link actions" href="/applications">Theo dõi ứng tuyển <ArrowUpRight size={15} /></Link></section>
        <section className="card stack"><div className="aside-note"><span className="tile-icon"><Flag size={19} /></span><SectionTitle>Điểm xuất phát</SectionTitle></div>
          {data.initial ? <><strong>{data.initial.title}</strong><p className="muted">{dateLabel(data.initial.createdAt)} · {data.initial.detail}</p>{data.initialSkills.length > 0 && <div className="tags">{data.initialSkills.map((skill) => <span className="tag" key={skill}>{skill}</span>)}</div>}{data.profile?.snapshots.length ? <small>CV gần nhất: {data.profile.snapshots[0].original}</small> : <small>Chưa đính kèm CV</small>}</> : <Empty title="Chưa có hồ sơ"><Link className="text-link" href="/profile">Thiết lập hồ sơ</Link></Empty>}
        </section>
        <section className="card stack"><SectionTitle>Nhật ký tiến bộ</SectionTitle>
          {data.timeline.length ? <ol className="timeline">{data.timeline.map((event) => <li key={event.id}><time dateTime={event.createdAt.toISOString()}>{dateLabel(event.createdAt)}</time><strong>{event.title}</strong><p>{event.detail}</p></li>)}</ol> : <p className="muted">Các lần cập nhật hồ sơ và cột mốc hoàn thành sẽ xuất hiện ở đây.</p>}
        </section>
      </aside>
>>>>>>> 0dd5eeaae8d2158fb1247b21eeaa4c54483b5798
    </div>
  </>;
}
